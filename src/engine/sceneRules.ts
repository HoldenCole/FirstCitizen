// How often the routine scenes come on their own, set by the player at any time (Settings, "Scenes that come on their
// own": R532). Each kept in the save (s.sflags.scene_<key>), so a game plays the same wherever it is loaded. The
// middle level is the ordinary game; "more" is how often they came before R531; "less" is only when you choose, for
// the scenes you can also open with an action, and rarely for the rest.
import type { GameState } from './types';

export const SCENE_KEYS = ['salutatio', 'market', 'festivals', 'eve', 'agents', 'ventures', 'rivals', 'habits'] as const;
export type SceneKey = (typeof SCENE_KEYS)[number];
export type SceneLevel = 'more' | 'normal' | 'less';
export const SCENE_LEVELS: SceneLevel[] = ['more', 'normal', 'less'];

export function sceneLevel(s: GameState, k: SceneKey): SceneLevel {
  const v = s.sflags[`scene_${k}`];
  return v === 'more' || v === 'less' ? v : 'normal';
}
export function setSceneLevel(s: GameState, k: SceneKey, v: SceneLevel): void {
  if (v === 'normal') delete s.sflags[`scene_${k}`];
  else s.sflags[`scene_${k}`] = v;
}

interface SceneNums {
  salutatio: { chance: number; gap: number };
  market: { gap: number; life: number };
  festivals: { gap: number };
  eve: { doubt: number };
  agents: { gap: number; chance: number };
  ventures: { chance: number; gap: number };
  rivals: { scenes: number; chance: number };
  habits: { run: number; fold: number };
}
/** The numbers each level means, for each kind of scene (the engine files read them from here). */
export const SCENE_NUMBERS: { [K in SceneKey]: Record<SceneLevel, SceneNums[K]> } = {
  /** the morning salutatio: a month's chance unbidden, and the months between unbidden ones */
  salutatio: { more: { chance: 0.14, gap: 0 }, normal: { chance: 0.02, gap: 12 }, less: { chance: 0, gap: Infinity } },
  /** market day: the months between unbidden ones after the first few, and how many in a life */
  market: { more: { gap: 4, life: 24 }, normal: { gap: 24, life: 10 }, less: { gap: Infinity, life: 0 } },
  /** a festival's scene: years between them */
  festivals: { more: { gap: 4 }, normal: { gap: 10 }, less: { gap: Infinity } },
  /** the night before the vote: every election, a close race (or the consulship), or never */
  eve: { more: { doubt: 0 }, normal: { doubt: 0.15 }, less: { doubt: 1 } },
  /** an agent abroad's letters: months between them at least, and a month's chance after that */
  agents: { more: { gap: 4, chance: 0.3 }, normal: { gap: 8, chance: 0.2 }, less: { gap: 12, chance: 0.12 } },
  /** a venture's news on the way: a voyage's chance, and the months between such news */
  ventures: { more: { chance: 0.5, gap: 0 }, normal: { chance: 0.25, gap: 6 }, less: { chance: 0.1, gap: 12 } },
  /** a rival candidate's moves: scenes in a campaign at most, and a month's chance */
  rivals: { more: { scenes: 99, chance: 0.55 }, normal: { scenes: 2, chance: 0.35 }, less: { scenes: 1, chance: 0.2 } },
  /** a small scene he has answered alike `run` times running is dealt with for him `fold` times before he is asked again (habits.ts) */
  habits: { more: { run: Infinity, fold: 0 }, normal: { run: 2, fold: 3 }, less: { run: 1, fold: 8 } },
};

export const sceneNums = <K extends SceneKey>(s: GameState, k: K): SceneNums[K] => SCENE_NUMBERS[k][sceneLevel(s, k)];

/** A festival's years between scenes at this setting (`base` is the festival's own, at the ordinary setting). */
export const festGap = (s: GameState, base: number): number => (sceneLevel(s, 'festivals') === 'normal' ? base : SCENE_NUMBERS.festivals[sceneLevel(s, 'festivals')].gap);
/** The player keeps festivals only when he chooses: none comes on its own. */
export const festOff = (s: GameState): boolean => sceneLevel(s, 'festivals') === 'less';
