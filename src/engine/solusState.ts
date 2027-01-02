// A life begun with nobody and nothing (R875): what it takes away, and what every other page may ask of it. The scenes and
// the work are engine/solus.ts; the words are data/solus.ts. Pure reads but for `leftAlone`; no dice.
import type { GameState, Person } from './types';
import { addOpinion, addRelation } from './util';
export { ruined } from './util';
import { lot, type Origin } from './origoState';
import { TOOK_GIFT, TOOKS, type Took, type Why } from '../data/solus';

/** He began with nobody, and he is that man still (his sons have a father). */
export const orphan = (s: GameState): boolean => !!s.flags.solus && s.player.generation === 1;
/** The boy with nobody, before his toga. */
export const orphanBoy = (s: GameState): boolean => orphan(s) && s.sflags.ward === s.playerId;
export const whyOf = (s: GameState): Why => (s.sflags.solWhy as Why) ?? 'fever';
export const tookOf = (s: GameState): Took => (s.sflags.solTook as Took) ?? 'street';
/** The man who had it all, if there was a man. */
export const takerOf = (s: GameState): Person | undefined => s.people[s.sflags.solFoe ?? ''];
/** The one who asked who he was, and pays. */
export const payerOf = (s: GameState): Person | undefined => { const p = s.people[s.sflags.solPays ?? '']; return p?.alive && !p.exiled ? p : undefined; };

/** Whether his lessons cost him nothing: whoever has him in his house sees to some, and the man who asked who he was to more. */
export function schoolPaid(s: GameState, course: string): boolean {
  if (payerOf(s) && ['letters', 'grammar', 'rhetoric'].includes(course)) return true; // for any boy who was noticed (R892, engine/puer.ts)
  if (!orphan(s)) return false;
  if (!orphanBoy(s)) return false;
  const t = tookOf(s);
  return course === 'letters' ? t !== 'street' : course === 'grammar' && t === 'friend' && !!s.people[s.sflags.guardian ?? '']?.alive;
}

/** What he would have had is taken away, and what those years gave him is given. Rolls no dice. */
export function leftAlone(s: GameState, o: Origin, startAge: number): void {
  const pc = s.people[s.playerId], p = s.player, take = <T,>(list: readonly T[], word: string): T => list[lot(s.seed, word) % list.length];
  const why = o.alone ?? 'fever', took = o.took ?? take(TOOKS, 'took'), when = s.year - (startAge < 16 ? 1 : 4);
  s.flags.solus = 1;
  s.sflags.solWhy = why; s.sflags.solTook = took;
  for (const x of Object.values(s.people)) if (x.familyId === s.playerFamilyId && x.id !== pc.id) { x.alive = false; x.deathYear = Math.max(when, x.birthYear); }
  p.money = 0; p.clients = 0; p.properties = []; p.influence = Math.max(0, p.influence - 8); p.popularity = Math.max(0, p.popularity - 5); p.stress += 10;
  p.diplomas = startAge < 16 ? [] : took === 'friend' ? ['letters', 'grammar'] : took === 'street' ? [] : ['letters'];
  s.families[s.playerFamilyId].wealth = 0;
  delete s.flags.equestrian;
  s.sflags.inimDid = 'mater:'; s.flags.inimN = 1; // there is no mother to tell him who his father's enemies were (engine/inimicitiae.ts)
  delete s.sflags.oriLeft;
  if (startAge >= 16) { const [k, n] = TOOK_GIFT[took]; pc.stats[k] = Math.min(20, pc.stats[k] + n); }
  if (why === 'fire' || why === 'man') {
    const old = s.sflags.inheritedFoe, men = Object.values(s.people).filter((x) => x.alive && !x.hist && x.gender === 'm' && x.senator && x.id !== s.princepsId && !s.families[x.familyId]?.isPlayer && s.year - x.birthYear >= 32 && s.year - x.birthYear <= 52).sort((a, b) => a.id.localeCompare(b.id));
    const own = men.filter((x) => x.familyId === old), foe = (own.length ? own : men)[lot(s.seed, 'taker') % Math.max(1, (own.length ? own : men).length)];
    if (foe) { s.sflags.solFoe = foe.id; if (why === 'man') { addRelation(s, foe.familyId, -15); addOpinion(foe, -20, 'Your father'); } }
  }
}
/** From this day he answers for himself: what is behind him is counted from here, and he knows what he wants. */
export function toMan(s: GameState): void {
  s.flags.solMan = s.year * 12 + s.month;
  if (!s.player.ambition) s.player.ambition = { id: 'ex_nihilo', base: 0, since: s.stats.monthsPlayed, marks: 0 };
}

