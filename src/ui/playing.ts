// What is played and what is settled, kind by kind (user's wish): every battle, siege, trial or race can be played, and every one
// can be left to the odds that it always had. A life and Conquest have their own choice, since a man may want the one long and the
// other quick. The two old switches (battles, games) stand for whatever has not been chosen by itself.
import { store, type Prefs } from './store';

export type BattleKind = 'field' | 'ranks' | 'siege' | 'sea';
export type CityKind = 'court' | 'senate' | 'speech' | 'election' | 'race' | 'plot';
export type PlayKind = BattleKind | CityKind;
export type Way = 'play' | 'settle';
export const BATTLES: readonly [BattleKind, string][] = [['field', 'Battles in the field'], ['ranks', 'Fights in the front rank'], ['siege', 'Sieges'], ['sea', 'Battles at sea']];
export const CITY: readonly [CityKind, string][] = [['court', 'Trials'], ['senate', 'Debates in the Senate'], ['speech', 'Speeches to the people'], ['election', 'Elections'], ['race', 'Races'], ['plot', 'Plots']];
/** the kinds that Conquest settles; there the front rank is only entered by whoever asks for it */
export const WARS: readonly [Exclude<BattleKind, 'ranks'>, string][] = [['field', 'Battles in the field'], ['siege', 'Sieges'], ['sea', 'Battles at sea']];
const isBattle = (k: PlayKind): k is BattleKind => BATTLES.some(([b]) => b === k);

const old = (p: Prefs, k: PlayKind): Way => (isBattle(k) ? p.battles : p.games === 'play' ? 'play' : 'settle');
/** How a life takes a thing of this kind. */
export const wayIn = (p: Prefs, k: PlayKind): Way => p.each?.[k] ?? old(p, k);
/** How Conquest takes it. */
export const wayInWar = (p: Prefs, k: Exclude<BattleKind, 'ranks'>): Way => p.eachWar?.[k] ?? 'play';
export const plays = (k: PlayKind): boolean => wayIn(store.prefs, k) === 'play';
export const playsWar = (k: Exclude<BattleKind, 'ranks'>): boolean => wayInWar(store.prefs, k) === 'play';

/** One kind chosen by itself, and a whole group at once. */
export const choose = (p: Prefs, k: PlayKind, v: Way): Partial<Prefs> => ({ each: { ...p.each, [k]: v } });
export const chooseWar = (p: Prefs, k: Exclude<BattleKind, 'ranks'>, v: Way): Partial<Prefs> => ({ eachWar: { ...p.eachWar, [k]: v } });
export function chooseAll(p: Prefs, group: 'battles' | 'city' | 'war', v: Way): Partial<Prefs> {
  if (group === 'war') return { eachWar: Object.fromEntries(WARS.map(([k]) => [k, v])) };
  const gone = new Set<string>((group === 'battles' ? BATTLES : CITY).map(([k]) => k)), each = Object.fromEntries(Object.entries(p.each ?? {}).filter(([k]) => !gone.has(k)));
  return { each, ...(group === 'battles' ? { battles: v } : { games: v === 'play' ? 'play' as const : 'quick' as const }) };
}
/** What a whole group is set to, or nothing when its kinds differ. */
export function groupWay(p: Prefs, group: 'battles' | 'city' | 'war'): Way | undefined {
  const l = group === 'war' ? WARS.map(([k]) => wayInWar(p, k)) : (group === 'battles' ? BATTLES : CITY).map(([k]) => wayIn(p, k));
  return l.every((x) => x === l[0]) ? l[0] : undefined;
}
export const KIND_WORD: Record<BattleKind, string> = { field: 'battles in the field', ranks: 'fights in the front rank', siege: 'sieges', sea: 'battles at sea' };
