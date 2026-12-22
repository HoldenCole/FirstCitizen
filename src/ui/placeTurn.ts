// So that no two events running open on the same picture. Each place has its second drawing (ui/placeMore.ts) or a
// second view of itself, from the other side and with other people in it. Which one a new event gets is settled by what
// the window showed last, and by nothing else: no chance in it, and nothing kept in the save.
import type { PlaceId, PlaceView } from './placeArt';

/** what one event was shown on; `id` names the event, its scene and its month */
export interface Seen { id: string; base: PlaceId; view: PlaceView }

/** the other drawings of the same ground, nearest first */
const ALSO: Partial<Record<PlaceId, PlaceId[]>> = {
  atrium: ['loom'], loom: ['atrium'], morning: ['atrium'], study: ['library', 'desk'], library: ['study'], desk: ['study'], porch: ['doorstep'], doorstep: ['porch'],
  dinner: ['summer'], forum: ['rostra'], rostra: ['forum'], curia: ['comitium'], comitium: ['curia'], court: ['basilica'], basilica: ['court'], temple: ['steps'], steps: ['temple'],
  school: ['portico'], harbour: ['docks'], docks: ['harbour'], farm: ['yard'], yard: ['farm'], road: ['highway'], highway: ['road'], baths: ['cloakroom'], cloakroom: ['baths'], street: ['tavern'], camp: ['watchfires'],
};
const HOW_FAR = 3;
export const pictureOf = (v: PlaceView): string => `${v.place}/${v.turn ?? 0}`;

/** The picture for an event, given what was shown before it, last first. `can` says whether a second place may stand here this year. */
export function turned(id: string, v: PlaceView, before: readonly Seen[], can: (p: PlaceId, v: PlaceView) => boolean): PlaceView {
  const last = before[0]; if (last && last.id === id && last.base === v.place) return { ...v, place: last.view.place, turn: last.view.turn };
  const ways: PlaceView[] = [v, ...(ALSO[v.place] ?? []).filter((p) => can(p, v)).map((place) => ({ ...v, place })), { ...v, turn: 1 as const }];
  const ago = (w: PlaceView): number => { const i = before.slice(0, HOW_FAR).findIndex((b) => pictureOf(b.view) === pictureOf(w)); return i < 0 ? HOW_FAR : i; };
  return ways.reduce((best, w) => (ago(w) > ago(best) ? w : best));
}
/** what the window has shown, last first: the life of the page and no longer */
let shown: Seen[] = [];
export function showNext(id: string, v: PlaceView, can: (p: PlaceId, v: PlaceView) => boolean): PlaceView {
  const view = turned(id, v, shown, can);
  shown = [{ id, base: v.place, view }, ...(shown[0]?.id === id ? shown.slice(1) : shown)].slice(0, HOW_FAR);
  return view;
}
