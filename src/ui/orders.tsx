// The foot of a battle (R744), one for the field, the wall and the water: the place that is chosen, what they did there last, and
// what the sign over them can be, in one line; under it the orders, each always on its own spot (orderSlots.ts).
import type { ComponentChildren } from 'preact';
import { inPlace, slotOf } from './orderSlots';

/** "Stirring: mostly they come on, now and then they charge." The sign is said in the colour that it has over them. */
export function Whom({ name, did, means, lied, none, ask }: { /** the way to the table of signs (signAsk.tsx) */ ask?: ComponentChildren; name: string; did?: string; means?: string; /** he has been caught at it (engine/signa.ts) */ lied?: string; /** why nothing can be told to them */ none?: string }) {
  const [sign, ...rest] = (means ?? '').split(':');
  return <div class="fg-whom"><b>{name}</b>{did && <small> {did}</small>}{means && !none && <p class="fg-means"><b>{sign}:</b>{rest.join(':')}{lied && <em> {lied}</em>}{ask}</p>}{none && <p class="fg-means">{none}</p>}</div>;
}
export interface Say { v: string; /** what it is good against */ n: ComponentChildren; /** what it costs, whatever they do */ you?: string }
/** One of the ways to the same end, with the orders that belong to it (R796): a siege has eight orders, and three ways into the town. */
export interface Route { head: string; /** how that way stands now, here */ now?: string; acts: readonly string[] }
export function Orders<T extends { act: string; lane?: number; to?: number }>({ slots, can, on, say, give, down, ways, tip, bare }: { /** one way of which nothing can be done today has no heading: a lesson */ bare?: boolean; /** the order that he is told to give (coach.tsx) */ tip?: (o: T) => boolean; ways?: readonly Route[]; slots: readonly string[]; can: readonly T[]; on: (o: T) => boolean; say: (o: T) => Say; give: (o: T) => void; /** he goes there himself; undefined where he cannot, now */ down?: { v: string; n: ComponentChildren; go: () => void } }) {
  const cell = (o: T | undefined, k: number) => { if (!o) return <span class={`fg-gap ${slots[k] === 'own' ? 'own' : ''}`} key={slots[k]} aria-hidden="true" />; const w = say(o), q = on(o); return <button class={`fg-verb ${q ? 'on' : ''} ${tip?.(o) ? 'tip' : ''} ${o.act === 'own' ? 'fg-own' : ''}`} key={slotOf(o)} data-act={o.act} data-slot={slotOf(o)} aria-pressed={q} onClick={() => give(o)}><span class="v">{k < 9 && <kbd class="key">{k + 1}</kbd>}{w.v}{w.you && <i>{w.you}</i>}</span><span class="n">{w.n}</span></button>; };
  const all = inPlace(slots, can).map((o, k) => ({ o, k, at: ways?.findIndex((w) => w.acts.includes(o?.act ?? slots[k])) ?? -1 }));
  return <>
    {ways?.map((w, i) => !(bare && !all.some((x) => x.at === i && x.o)) && <div class="fg-way" key={w.head}><p>{w.head}{w.now && <small>{w.now}</small>}</p>{all.filter((x) => x.at === i).map((x) => cell(x.o, x.k))}</div>)}
    {all.filter((x) => x.at < 0).map((x) => cell(x.o, x.k))}
    {down ? <button class="fg-verb" data-act="down" onClick={down.go}><span class="v">{down.v}</span><span class="n">{down.n}</span></button> : slots.includes('down') && <span class="fg-gap" aria-hidden="true" />}
  </>;
}
