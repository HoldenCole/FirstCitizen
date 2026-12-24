// Conquest: what is told of a war (R735): names won and lost after a battle; and at the end where it was fought, what became of
// the men who led it, and which war comes next.
import { WARS } from '../data/conquest';
import type { Result } from '../engine/conquest/rules';
import { other, placeOf, sideOf, yearAt, type Conquest } from '../engine/conquest/state';
import { yearLabel } from '../engine/util';
import type { Fact } from './facts';

export function honourFacts(r: Result): Fact[] {
  const h = r.honour; if (!h) return [];
  return [...(h.named ? [{ label: `They are ${h.named.replace(/^The /, 'the ')} now`, value: '', cls: 'up' as const }] : []), ...(h.gone ?? []).map(([t]) => ({ label: `${t} fell`, value: '', cls: r.won ? 'up' as const : 'down' as const })), ...(h.hurt ? [{ label: `${h.hurt} is wounded`, value: '', cls: 'down' as const }] : []), ...(h.caught ? [{ label: `${h.caught[0]} is taken`, value: '', cls: r.won ? 'up' as const : 'down' as const }] : [])];
}
const OF = { field: '', siege: 'the walls of ', sea: 'the sea off ' } as const;
/** The battles of the war in their order, and the fates of its commanders. */
export function Tale({ c }: { c: Conquest }) {
  const l = c.tale ?? [], he = other(c.me), names = (of: 0 | 1) => [...new Set([...c.armies.filter((a) => a.side === of).map((a) => `${a.chief.name}${a.chief.wins ? `, ${a.chief.wins} ${a.chief.wins > 1 ? 'victories' : 'victory'}` : ''}`)])];
  if (!l.length) return null;
  const shown = l.length > 10 ? [...l.slice(0, 4), ...l.slice(-6)] : l, taken = c.held ?? [], fell = c.fallen ?? [];
  const fates = [...names(c.me).slice(0, 3).map((x) => `${x}.`), ...fell.map((x) => `${x.name} fell.`), ...taken.map((x) => `${x.name} is ${x.of === c.me ? `a prisoner of ${sideOf(c, he).name.replace(/^The /, 'the ')}` : 'your prisoner'}.`)];
  return <><ol class="cq-tale" aria-label="The battles">{shown.map((x, i) => <li key={i} class={x.won ? 'won' : 'lost'}>{yearLabel(yearAt(c, x.turn))} <b>{OF[x.kind]}{placeOf(c, x.at).name}</b> {x.won ? 'won' : 'lost'}</li>)}</ol>{fates.length > 0 && <p class="cq-fates">{fates.join(' ')}</p>}</>;
}
/** The war that comes after this one in the list, for the one who has just ended it. */
export const nextWar = (c: Conquest) => WARS[(WARS.findIndex((w) => w.id === c.war) + 1) % WARS.length];

