// Conquest: what is seen of him, drawn and said (R743). An army in sight stands on the map with the road it came by; one that
// is out of sight is a shadow at the place where it was seen last; and when one is pressed, the roads that it can take.
import { showsNext } from '../engine/conquest/first';
import { canRide, ghosts, reach, ride, RIDERS, seenAt, sees } from '../engine/conquest/sight';
import { armiesOf, near, other, placeOf, sideOf, war, type Army, type Conquest } from '../engine/conquest/state';
import { shortOf } from '../engine/conquest/strategy';
import { marchArt, roadD, sheetOf } from './conquestArt';
import { Verb } from './conquestKit';

/** An army of his in sight that marched in his last turn: by which road it came. */
export const trails = (c: Conquest): string => armiesOf(c, other(c.me)).filter((a) => a.went === c.turn - 1 && a.from && a.from !== a.at && sees(c, a.at) && near(c, a.from).some((n) => n.to === a.at)).map((a) => `<g class="cq-trail"><path d="${roadD(war(c), a.from!, a.at)}" fill="none" stroke-width="${sheetOf(war(c)).u * 0.95}" stroke-linecap="round" stroke-dasharray="0.1 ${sheetOf(war(c)).u * 1.6}"/></g>`).join('');
/** Where the army that is looked at can be when his turn is over. */
export function reachArt(c: Conquest, at?: string): string {
  const a = at !== undefined ? seenAt(c, at) : undefined; if (!a) return ''; const w = war(c), s = sheetOf(w), l = reach(c, a), first = near(c, a.at).map((n) => n.to).filter((k) => l.includes(k));
  return `<g class="cq-reach">${first.map((k) => `<path d="${roadD(w, a.at, k)}" fill="none" stroke-width="${s.u * 0.5}"/>`).join('')}${l.map((k) => `<ellipse cx="${s.at[k][0]}" cy="${s.at[k][1]}" rx="${s.u * 3}" ry="${s.u * 1.15}" fill="none" stroke-width="${s.u * 0.34}"/>`).join('')}</g>`;
}
/** His marches, for the first lesson and for whoever asks for them in the settings. */
export const planned = (c: Conquest): string => (showsNext(c) ? c.plan.map((p) => { const a = c.armies.find((x) => x.id === p.army); return a && a.at !== p.to ? `<g>${marchArt(war(c), a.at, p.to, 'cq-plan')}</g>` : ''; }).join('') : '');
/** The shadows: not where your own men stand and see for themselves. */
export const shadows = (c: Conquest) => ghosts(c).filter((g) => !sees(c, g.at));

/** What is known of a place that nobody of yours looks on. */
export function Unseen({ c, at }: { c: Conquest; at: string }) {
  if (sees(c, at)) return null; const g = ghosts(c).find((x) => x.at === at);
  return <b class="fg-whom">{g ? `${shortOf(g.a.chief.name)} was here on turn ${g.turn}, with ${g.n} ${g.n === 1 ? 'band' : 'bands'}.` : 'Out of sight: who is here now, nobody knows.'}</b>;
}
export function Riders({ c, at, act }: { c: Conquest; at: string; act: (f: () => void) => void }) {
  const can = canRide(c, at); if (!can) return null;
  return <Verb name="Send riders" say={`${RIDERS} silver: they see it, and a step around`} why={can === true ? undefined : can} onClick={() => act(() => { const l = ride(c, at); c.news.push({ at, by: c.me, kind: 'word', text: l.length ? `Riders: ${l.slice(0, 2).map((a: Army) => `${shortOf(a.chief.name)} at ${placeOf(c, a.at).name}, ${a.units.length} ${a.units.length === 1 ? 'band' : 'bands'}`).join('; ')}` : `Riders: no army near ${placeOf(c, at).name}`, good: true }); })} />;
}
/** Which way a people of neither side leans. */
export const leanSay = (c: Conquest, at: string): string => { const l = c.lean?.[at]; return l === undefined || c.towns[at].owner !== 2 ? '' : l === c.me ? ' They speak well of you.' : ` They would rather have ${sideOf(c, other(c.me)).name}.`; };
