// What stands on a man's list at his age, and nothing else (R877): pure, and read by the list itself (engine/actions.ts), by the
// places of the city (engine/ring.ts) and by the page. The deeds are engine/gradus.ts; the words, data/gradus.ts.
import { AT, PARTS, STAGES, type Part, type Stage } from '../data/gradus';
import { isWard } from './childState';
import { tooOldFor } from './oldAgeState';
import type { GameState, Person } from './types';
import { age, player } from './util';

const me = (s: GameState): number => age(s, player(s));

// ————————————————— Sixteen to twenty: a few things at a time —————————————————
/** Is his list opened to him by stages? Only in a life begun since there were any, and until he is twenty-one or has a place in the state. */
export function inStages(s: GameState): boolean {
  if (!s.flags.stagesOn || isWard(s)) return false;
  const a = me(s), pc = player(s);
  return a >= AT.grown && a < AT.stagesEnd && !pc.senator && !pc.currentOffice && !s.player.soldier && !s.player.aide && !s.player.command && !s.player.staffPost && !s.player.post && s.princepsId !== s.playerId;
}
/** The door to each: what opens it before the year does. */
const DOORS: Record<Stage['id'], (s: GameState) => boolean> = {
  forum: (s) => (s.flags.gra_n_tirocinium ?? 0) >= 1,
  table: (s) => (s.flags.gra_n_befriend ?? 0) >= 2,
  temple: (s) => (s.flags.gra_n_sacrifice ?? 0) >= 1,
  money: (s) => !!s.player.calling || (s.flags.gra_n_manage_estates ?? 0) >= 2,
  abroad: (s) => !!s.flags.veteran || !!s.player.postsHeld?.length || s.flags.tab_at !== undefined || (s.flags.gra_n_abroad_season ?? 0) >= 1,
  great: (s) => (s.flags.gra_n_plead_case ?? 0) >= 3,
};
export const stageOpen = (s: GameState, x: Stage): boolean => me(s) >= x.from || DOORS[x.id](s);
/** The stages still before him. */
export const stagesLeft = (s: GameState): Stage[] => (inStages(s) ? STAGES.filter((x) => !stageOpen(s, x)) : []);
const STAGE_OF = new Map(STAGES.flatMap((x) => x.ids.map((id): [string, Stage] => [id, x])));
/** Not on his list yet. It is only the list: nothing here is forbidden him, and a letter that asks for one of these is answered. */
export const laterOn = (s: GameState, id: string): boolean => { const x = STAGE_OF.get(id); return !!x && inStages(s) && !stageOpen(s, x); };

// ————————————————— From fifty-five —————————————————
/** The son who has part of the house in his hands, if he is there to hold it. */
export const partSon = (s: GameState): Person | undefined => { const p = s.people[s.sflags.gra_son ?? '']; return p?.alive && !p.exiled && p.id !== s.playerId && p.familyId === s.playerFamilyId ? p : undefined; };
export const partGiven = (s: GameState, id: Part['id']): boolean => !!s.flags[`gra_p_${id}`] && !!partSon(s);
export const partsGiven = (s: GameState): number => PARTS.filter((x) => partGiven(s, x.id)).length;
const PART_OF = new Map(PARTS.flatMap((x) => x.gone.map((id): [string, Part['id']] => [id, x.id])));

/** Work that a man of his years has put down, or put into his son's hands. */
export function ageHides(s: GameState, id: string): boolean {
  const part = PART_OF.get(id);
  if (part && partGiven(s, part)) return true;
  if (me(s) < AT.old) return false;
  const p = s.player;
  if (id === 'train_arms') return !p.command && !p.soldier && !p.staffPost && !p.aide;
  if (id === 'keep_lupercalia' || id === 'study_rhetoric') return true; // he teaches it now
  if (id === 'take_calling') return !p.calling && me(s) >= AT.late;
  if (id === 'abroad_season') return me(s) >= AT.late + 5;
  if (id === 'seek_staff_post' || id === 'mercator_go') return !!tooOldFor(s, 'post');
  if (id === 'seek_command_senate' || id === 'seek_command_people') return !!tooOldFor(s, 'field');
  return false;
}
