// The player in the pictures of the stage: the figure that stands for him has his portrait's hair, beard and skin
// (ui/looks.ts) and the dress of his rank. The window fills this in (ui/stage.tsx); the plates read it through
// Cast.mine (ui/stageKit.ts), which also sets the one mark by which he is found at once: a red line under his feet.
import type { MeLook, StageView } from '../engine/stage';
import type { GameState, Person } from '../engine/types';
import { portray } from './looks';

const kind = (part: string | undefined, or: string): string => part?.replace(/^\w_/, '') ?? or;

/** How a man looks, for the stage. */
export function meOf(s: GameState, p: Person, wife?: Person): MeLook {
  const x = portray(s, p), worn = x.dress.map((d) => d.part);
  const w = wife ? portray(s, wife) : undefined;
  return {
    hair: kind(x.hair, 'none').replace(/^short$/, 'crop'), beard: kind(x.beard, 'none'), skin: [...x.skin], hairRgb: [...x.hairRgb], beardRgb: [...x.beardRgb],
    rank: worn.includes('m_picta') ? 'picta' : worn.some((d) => /praetexta/.test(d)) ? 'border' : p.senator ? 'stripe' : 'plain',
    ...(s.year - p.birthYear < 14 && p.alive ? { child: true } : {}),
    ...(w ? { wife: { skin: [...w.skin], hairRgb: [...w.hairRgb] } } : {}),
  };
}
/** The view with the player's own looks in it: the first of those on his side, alive or dead. */
export function withMe(s: GameState, v: StageView): StageView {
  const p = s.people[v.us[0]?.id ?? ''] ?? s.people[s.playerId];
  if (!p || p.gender !== 'm') return v;
  return { ...v, me: meOf(s, p, s.people[p.spouseId ?? '']) };
}
