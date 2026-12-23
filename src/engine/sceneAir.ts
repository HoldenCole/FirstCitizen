// What the words of a scene say of its weather and its room, so that the picture over them can agree (engine/stage.ts for
// the full-screen scenes, ui/places.ts for the ordinary ones): rain drives a hearing indoors, and the picture shows a hall
// with rain in its windows and no red sun. Only what is told as happening here and now counts: what somebody says is left
// out, and so are other days, other places, and the habits of a man ("goes bareheaded in the rain"). Pure.
import type { GameState } from './types';

export type Weather = 'rain' | 'cloud' | 'snow' | 'fog' | 'heat';
export interface Air { weather?: Weather; /** the hearing has gone under a roof */ room?: 'basilica' }

const RAIN = /\b(it is (still )?raining|rain drives|(stands?|waits?|out|on the Capitol,|wall|tents) in the rain\b|(begun|begins|beginning|starting|comes on) to rain|rain comes down|then the rain comes|listen to the rain|the rain (on|does not stop|goes on)|out of the rain|does rain|cold and endless rain|the wet one\. It has rained|there has been hail)/i;
const CLOUD = /\b(looks like rain|smells of rain|low cloud)\b/i;
const SNOW = /\b(it is snowing|snow is falling|snow lies|you meet the snow|there is sleet in)\b/i;
const FOG = /\b(in the fog|(the )?(fog|mist) (lies|hangs|drips)|thick with mist)\b/i;
const HEAT = /\b((?<!when )it is (very |so |already )?hot(?=[.,;:])|in the (great )?heat(?=[.,;:])|heat of the day)/i;
const ROOM = /\b(indoors, into the Basilica|hears? (you|it|the case) in the Basilica)\b/;

/** Scenes whose words speak of a sky that is not over them, and scenes that say it in words of their own. */
const OWN: Record<string, Weather | ''> = {
  throne_envoys: 'rain', hg_tra_departure: 'rain', novicius_scutum: '', hg_tzi_milan: '', hg_cat_pater: '', ruina: '', prim_paries_2: 'rain', tiber_flood: 'cloud',
};
/** the telling alone: no speech, no marks */
export const tellingOf = (t: string): string => t.replace(/<[^>]+>/g, ' ').replace(/[“"][^”"]*[”"]/g, ' ').replace(/\s+/g, ' ');

/** The weather and the room the words give the scene. */
export function airOf(id: string, text: string): Air {
  const t = tellingOf(text), own = OWN[id];
  const weather = own !== undefined ? own || undefined : RAIN.test(t) ? 'rain' : SNOW.test(t) ? 'snow' : FOG.test(t) ? 'fog' : CLOUD.test(t) ? 'cloud' : HEAT.test(t) ? 'heat' : undefined;
  return { ...(weather ? { weather } : {}), ...(ROOM.test(t) ? { room: 'basilica' as const } : {}) };
}

/** A scene in several steps keeps the weather it began in: the rain that drove a court indoors is not over when the
 *  speeches begin. Written when a step says something of it, read by the steps that do not. */
export function keepAir(s: GameState, kind: string, step: number, air: Air): void {
  if (air.weather || air.room) s.sflags.stageAir = [kind, s.year, air.weather ?? '', air.room ?? ''].join(' ');
  else if (step <= 1) delete s.sflags.stageAir;
}
export function keptAir(s: GameState, kind: string): Air {
  const [k, y, w, room] = (s.sflags.stageAir ?? '').split(' ');
  return k === kind && Number(y) === s.year ? { ...(w ? { weather: w as Weather } : {}), ...(room ? { room: 'basilica' as const } : {}) } : {};
}
