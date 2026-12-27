// How a man dies at once (R710): which death fits the life he has led, and no head of a house in the way in which another
// head of it did (engine/domusMemoria.ts). Read on the day itself, before anything of his is handed on (engine/family.ts
// deathScene; engine/valetudo.ts naturalDeath). No dice, and no events: the scenes are engine/mortes.ts, the words
// data/mortes.ts.
import type { GameState, Person } from './types';
import { BOOKS, DEATHS, DEATH_OF, FALLS, REST_AWAY, REST_HOME, type Death, type Manner, type Need, type RestKey } from '../data/mortes';
import { houseLine, houseTurn } from './domusMemoria';
import { hasAtrium } from './house';
import { household } from './householdState';
import { bestFriend, nameOf, wifeNow } from './intima';
import { about, marks, stillWronged } from './forma';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { placeOf } from './place';
import { age, player, shortName } from './util';

type Ctx = Record<string, string | number>;
const LAND = ['farm', 'olive', 'vineyard', 'villa', 'latifundium'];
const HUMBLE = ['plebs', 'libertus', 'freedman', 'conscript'];
/** The posts held abroad (engine/imperial.ts POSTS, which this file may not load): with an army, and without one. */
export const CAMP_POSTS = new Set(['trib_lat', 'leg_legionis', 'praef_coh', 'trib_ang', 'praef_alae']), CIVIL_POSTS = new Set(['procurator', 'praef_aegypti']);
/** What is true of his life on the day that he dies. */
function meets(s: GameState, n: Need): boolean {
  const pc = player(s), p = s.player, home = placeOf(s).home && p.inRome && !pc.exiled && !p.soldier && !p.command;
  // a post at Rome is held from his own house; one abroad has a tribunal of its own, or a camp
  const abroad = !!p.post && !p.inRome && (CAMP_POSTS.has(p.post.id) || CIVIL_POSTS.has(p.post.id)), camp = abroad && CAMP_POSTS.has(p.post!.id);
  switch (n) {
    case 'home': return home;
    case 'senator': return home && !!pc.senator;
    case 'baths': return home && s.year >= -150;
    case 'land': return home && s.month >= 3 && s.month <= 9 && p.properties.some((x) => LAND.includes(x.type));
    case 'games': return home && s.month >= 3 && s.month <= 10;
    case 'desk': return home && (p.clients >= 15 || !!pc.senator);
    case 'court': return home && (s.flags.casesWon ?? 0) >= 5;
    case 'trade': return home && ((p.ventures?.length ?? 0) > 0 || p.calling?.id === 'mercator');
    case 'horse': return home && age(s, pc) < 60 && (!!pc.senator || !!s.flags.equestrian);
    case 'friend': { const f = bestFriend(s); return home && !!f && !f.exiled; }
    case 'road': return p.inRome && !pc.exiled && !p.soldier && !p.command && !abroad && !isCaptive(s);
    case 'chair': return !p.soldier && ((abroad && !camp) || !!p.command);
    case 'tent': return !!p.soldier || camp || (p.command?.legions ?? 0) > 0;
    case 'exile': return !!pc.exiled && !isCaptive(s);
    case 'work': return home && !pc.senator && HUMBLE.includes(s.sflags.background ?? '') && s.player.generation <= 2;
  }
}
/** The cause of a sudden natural death. A place of his own (his chair, his tent, his exile) comes before a road or an inn. */
export function suddenCause(s: GameState): string {
  const a = age(s, player(s)), fit = (d: Death) => a >= (d.from ?? 0) && meets(s, d.need), at = (f: (d: Death) => boolean) => DEATHS.map((d, i) => (f(d) ? i : -1)).filter((i) => i >= 0);
  const away = at((d) => ['chair', 'tent', 'exile'].includes(d.need) && fit(d)), fits = away.length ? away : at(fit);
  return fits.length ? DEATHS[houseLine(s, 'mors', fits)].cause : a >= 55 ? 'suddenly, of a stroke at his own table' : 'suddenly, of a fever caught on the road';
}
/** By whose hand, where the scene of it is told from the evening before; the rest (the clubs on the Capitol, a martyr's end, a
 *  man's own hand) have had their scene already, and keep the few lines. */
export function mannerOf(cause: string): Manner | undefined {
  if (/^stabbed|^murdered by/.test(cause)) return 'murder';
  if (/^executed|^found in hiding|^caught in flight|^betrayed by/.test(cause)) return 'taken';
  if (/^killed (?:at|in the Teutoburg|on the Po|fighting)|^leading his|front rank|^riding to bring|the eagle of (?:his|the) legion|^cut down with/.test(cause) && !/parley|Capitol|Aventine/.test(cause)) return 'battle';
  return undefined;
}
/** Where a man fell, when the manner of his end names it: "killed at Cannae, in the river" is at Cannae. */
export const fellAt = (cause: string): string | undefined => (mannerOf(cause) === 'battle' ? /\b(?:at|before|in the|on the) [A-Z][a-z]+(?: [A-Z][a-z]+)*/.exec(cause)?.[0] ?? 'on the field' : undefined);
/** What the scene is told: the facts of his last day, taken while they are still his. Nothing for a boy. */
export function eveOf(s: GameState, heir: Person, heirRel: string, cause: string): Ctx {
  const pc = player(s), d = DEATH_OF.get(cause), manner = d ? undefined : mannerOf(cause);
  if ((!d && !manner) || age(s, pc) < 17 || isWard(s) || isCaptive(s)) return {};
  const wife = wifeNow(s), friend = bestFriend(s), a = about(s), home = !!d && d.id !== 'road' && !['chair', 'tent', 'exile'].includes(d.need);
  const m = marks(s), worst = m.worst.filter((x) => stillWronged(s, x, m)).map((x) => s.people[x.pid]).find((p) => !!p?.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId), foe = worst;
  const slave = household(s).filter((x) => !x.freed).sort((x, y) => y.loyalty - x.loyalty)[0];
  const camp = manner === 'battle' || d?.id === 'tent', rich = s.player.money;
  const can: Record<RestKey, boolean> = {
    letter: !!foe?.alive && !camp && foe.gender === 'm', loan: home && rich >= 2000 && hasAtrium(s), words: home && age(s, heir) >= 15, wish: home && !!wife, coins: home && rich >= 5000 && hasAtrium(s),
    slave: !!slave && !camp, tree: home && hasAtrium(s), stranger: home && hasAtrium(s), ring: camp && heirRel === 'son' && !!pc.fatherId, home: camp, promise: camp && !!s.player.soldier,
  };
  const list = (camp ? REST_AWAY : REST_HOME).filter((k) => can[k]), all = [...REST_HOME, ...REST_AWAY];
  const rest = list.length ? all[houseLine(s, 'undone', list.map((k) => all.indexOf(k)))] : '';
  const of = rest === 'letter' ? foe : rest === 'wish' ? wife : undefined;
  return {
    ev: d?.id ?? manner!, vi: manner ? houseTurn(s, `fall_${manner}`, FALLS[manner].length) : 0, n: rest ? 0 : 1, ...(rest ? { rest } : {}), book: houseTurn(s, 'daybook', BOOKS),
    ...(of ? { restPid: of.id, restName: rest === 'wish' ? nameOf(of) : shortName(of) } : rest === 'slave' ? { restPid: slave.id, restName: slave.name.split(' ').pop()! } : {}),
    eWife: wife ? nameOf(wife) : '', eFriend: friend ? shortName(friend) : '', eFoe: foe ? shortName(foe) : '', eSlave: slave?.name.split(' ').pop() ?? '', eSt: a.steward, eHeir: nameOf(heir), ...(manner === 'battle' ? { eAt: fellAt(cause)! } : {}), eBack: home ? 'near' : manner === 'murder' || manner === 'taken' ? 'near' : 'far',
  };
}
