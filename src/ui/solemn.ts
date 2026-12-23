// The solemn moments: a death, a funeral, a grave. The telling stands alone there; what it did to the purse and the name is
// said afterwards, in a small note, when the window is shut. The choices keep their odds but are told in words, not sums.
import { figureLine, readResult } from './facts';
import { store } from './store';

const SOLEMN: ReadonlySet<string> = new Set(['mors_lectus', 'mors_subita', 'last_days', 'succession', 'stage_heir', 'stage_atrium', 'stage_bier', 'death_in_family', 'foster_death', 'mask_funeral', 'child_eulogy',
  'tiro_funeral', 'rival_funeral', 'inst_mors', 'lis_mors', 'expositio_dies', 'luctus_annus', 'luctus_parentalia', 'pue_last', 'pue_tomb', 'urbs_tomb', 'canis_mors']);
export const isSolemn = (id: string | undefined): boolean => !!id && SOLEMN.has(id);

/** What is told at once, and what waits: without the figures, unless there is nothing but figures. */
export function hushed(id: string, text: string): { text: string; later?: string } {
  if (!isSolemn(id) || !text) return { text };
  const { prose, facts } = readResult(text);
  return prose && facts.length ? { text: prose, later: `${facts.map(figureLine).join(', ')}.` } : { text };
}
/** the telling now, and a note of the rest when the window is shut */
export function hush(id: string, title: string, text: string): string {
  const h = hushed(id, text); if (h.later) store.afterwards(title, h.later);
  return h.text;
}
