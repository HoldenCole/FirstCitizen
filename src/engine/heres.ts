// The first two years of an heir (R545): four scenes that only a man has who has just been left a house, in a fixed order
// and months apart, before the ordinary run of his life begins. The words are data/heres.ts.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { HEIR_MORE, HEIR_MORE_TITLES, HEIR_ORDER, HEIR_SCENES, HEIR_TITLES, type HeirScene, type HeirTold } from '../data/heres';
import { about, marks } from './forma';
import { nemesisHead } from './houses';
import { nameOf } from './intima';
import { houseLine, houseTurn } from './domusMemoria';
import { isWard } from './childState';
import { hasAtrium } from './house';
import { isFreedman } from './libertusState';
import { told, type Ctx } from './scenae';
import { age, player, shortName } from './util';
import { onThrone } from './whoNow';

/** The months of his headship when each may come, and the last in which any may. */
export const HEIR_FROM = [2, 6, 11, 16] as const;
export const HEIR_UNTIL = 30;
const now = (s: GameState): number => s.stats.monthsPlayed;

/** The man whose house it was: the last head who died, and is of the family. */
const oldOne = (s: GameState): Person | undefined => s.people[s.sflags.heresOf ?? ''];
const foe = (s: GameState): Person | undefined => {
  const at = (s.sflags.graveWord ?? '').split('|')[0], p = s.people[at];
  const ok = (x?: Person): x is Person => !!x?.alive && !x.exiled && x.familyId !== s.playerFamilyId && x.gender === 'm' && age(s, x) >= 20;
  if (ok(p)) return p;
  const w = marks(s).worst.map((x) => s.people[x.pid]).find(ok), n = nemesisHead(s);
  return w ?? (ok(n) ? n : undefined);
};
/** The brother or sister who is grown and of the same father. */
const other = (s: GameState): Person | undefined => {
  const me = player(s), d = s.sflags.heresOf;
  return (s.people[d ?? '']?.childrenIds ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled && p.id !== me.id && age(s, p) >= 15).sort((a, b) => a.birthYear - b.birthYear)[0];
};
const whoIn = (s: GameState, k: HeirScene): Person | undefined => (k === 'foe' ? foe(s) : k === 'sib' ? other(s) : undefined);
const needsOne = (k: HeirScene): boolean => k === 'foe' || k === 'sib';

function told0(s: GameState, c: Ctx): HeirTold {
  const me = player(s), d = oldOne(s), p = s.people[String(c.pid ?? '')], k = String(c.k);
  const blood = !!d && me.fatherId === d.id, son = blood || (!!d && me.adoptedBy === d.id), old = son ? 'your father' : d ? shortName(d) : 'the old master';
  const [gp, how] = (s.sflags.graveWord ?? '').split('|');
  return {
    old, steward: String(c.st ?? about(s).steward),
    who: p ? (k === 'sib' ? nameOf(p) : shortName(p)) : '', f: p?.gender === 'f', tie: k === 'sib' ? (p?.gender === 'f' ? 'sister' : 'brother') : son ? 'son' : 'heir',
    answered: gp && gp === c.pid ? how ?? '' : '', thought: s.sflags.heresThought, way: s.sflags.heresWay, v: Number(c.v ?? 0) % 5 || (blood ? 0 : 1), // his school tablets are kept only for a son who was a boy in this house
  };
}
Object.assign(EVENTS, {
  heres_novus: told({
    id: 'heres_novus', image: '🗝', title: (_s, c) => HEIR_MORE_TITLES[String(c.k) as HeirScene]?.[Number(c.o ?? 0) - 1] ?? HEIR_TITLES[String(c.k) as HeirScene] ?? 'The House Is Yours',
    valid: (s, c) => !onThrone(s) && (!needsOne(String(c.k) as HeirScene) || !!s.people[String(c.pid ?? '')]?.alive),
  }, {
    beat: (s, c) => (HEIR_MORE[String(c.k) as HeirScene]?.[Number(c.o ?? 0) - 1] ?? HEIR_SCENES[String(c.k) as HeirScene])?.(told0(s, c)),
    who: (s, c) => s.people[String(c.pid ?? '')], most: 4,
  }),
});

/** The next of them, when its month has come. A scene without its person is passed over. */
export function heirScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const at = s.flags.heresAt;
  if (at === undefined || !s.player.inRome || player(s).exiled || s.player.soldier || isWard(s) || age(s, player(s)) < 16 || isFreedman(s) || onThrone(s) || !hasAtrium(s) || s.gameOver) return undefined;
  const m = now(s) - at;
  for (let n = s.flags.heresN ?? 0; n < HEIR_ORDER.length; n++) {
    if (m > HEIR_UNTIL) { delete s.flags.heresAt; return undefined; }
    if (m < HEIR_FROM[n]) return undefined;
    s.flags.heresN = n + 1;
    const k = HEIR_ORDER[n], p = whoIn(s, k);
    if (needsOne(k) && !p) continue;
    s.flags.nearAt = now(s);
    return { eventId: 'heres_novus', ctx: { k, ...(k === 'desk' ? { v: houseLine(s, 'novus_desk', oldOne(s)?.id === player(s).fatherId ? [0, 1, 2, 3, 4] : [1, 2, 3, 4]) } : { o: houseTurn(s, `novus_${k}`, 1 + (HEIR_MORE[k]?.length ?? 0)) }), st: about(s).steward, ...(p ? { pid: p.id } : {}) } };
  }
  return undefined;
}
