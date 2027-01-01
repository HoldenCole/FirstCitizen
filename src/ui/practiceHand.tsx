// The hand of the lessons (R749): it points at a thing on the screen, with one line, and is gone when an order is given. How it finds
// a place that covers nothing is handPlace.ts, as for the hand of the wars (conquestLearn.tsx).
import { useEffect, useRef } from 'preact/hooks';
import type { Part } from '../engine/conquest/drillWords';
import { still } from './conquestKit';
import { HAND, tight } from './conquestLearn';
import { lay, standing } from './handPlace';

const has = (q: string, t: RegExp) => (p: ParentNode): Element | undefined => [...p.querySelectorAll(q)].find((e) => t.test(e.textContent ?? '') && e.getClientRects().length > 0), one = (q: string) => (p: ParentNode): Element | undefined => [...p.querySelectorAll(q)].find((e) => e.getClientRects().length > 0);
const act = (a: string) => one(`.fg-verb[data-act="${a}"]`);
const WHERE: Record<Part, (p: ParentNode) => Element | undefined> = {
  sign: has('.fg-tag.up b.does', /\S/), order: one('.fg-verbs .fg-verb'), trumpet: one('.fg-trumpet'), press: act('press'), hold: act('hold'), give: act('give'), ram: act('ram'), shoot: act('shoot'), guard: act('guard'), storm: act('storm'), man: act('man'), fire: act('fire'), mend: act('mend'), shear: act('shear'), theirHeart: (p) => [...p.querySelectorAll('.fg-at:not(.ours)')].find((e) => e.querySelector('b.does')?.textContent)?.querySelector('.fg-heart') ?? undefined, ourHeart: one('.fg-at.ours.on .fg-heart'),
  breath: has('.fg-verb .n i', /breath/), did: has('.fg-whom small', /\S/), tired: (p) => [...p.querySelectorAll('.fg-at:not(.ours)')].find((e) => e.querySelector('b.does')?.textContent)?.querySelector('em') ?? undefined, general: has('.fg-line', /cunning/), settle: has('.fg-quick', /Settle/), left: one('.fg-left'), wheel: has('.fg-verb', /Wheel/),
  wall: one('.fg-at.on .fg-tag:not(.up) em'), work: one('.fg-at.on .fg-tag:not(.up) small'), men: one('.fg-at.on .fg-heart'), army: has('.fg-me span', /army/), heart: has('.fg-me span', /heart/), corn: has('.fg-me span', /corn/), time: has('.fg-me span', /must go|Help comes/), wind: has('.fg-me span', /Wind/), hulls: has('.fg-me span', /hulls/), theirs: has('.fg-me span', /^Theirs/),
  arm: one('.fg-front path[stroke-dasharray="1 10"] + circle'), chance: has('[data-act="shove"], [data-act^="foe"]', /%/), shield: has('.fg-me span', /Shield/), breathing: has('.fg-me span', /Breath/), health: has('.fg-me span', /Health/), line: has('.fg-me span', /The line/), open: has('[data-act^="foe"]', /open/), cover: one('[data-act="left"], [data-act="right"]'),
};
const root = (): ParentNode => document.querySelector('.pr') ?? document;
export const there = (at: Part): boolean => !!WHERE[at](root());
export function Hand({ at, line }: { at: Part; line: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let was = '', seen = ''; const el = box.current!, say = el.querySelector<HTMLElement>('p')!;
    const put = () => {
      const t = WHERE[at](root()), r = t?.getBoundingClientRect(); if (!t || !r || !r.width || document.querySelector('.cq-ask, .fg-svg.wm-on')) { el.style.visibility = 'hidden'; was = seen = ''; return; }
      const what = standing(root(), t), key = [line, innerWidth, innerHeight, r.left, r.top, what.strict.length].map((x) => (typeof x === 'number' ? Math.round(x) : x)).join(); if (key === was) return; if (key !== seen) { seen = key; return; } was = key;
      const sizes = [336, 250, 200, 158].filter((w) => w < innerWidth - 16).map((w) => { say.style.maxWidth = `${w}px`; return { ...tight(say), m: w }; }).filter((x, k, q) => !k || x.w < q[k - 1].w - 8), o = lay({ x: r.left, y: r.top, w: r.width, h: r.height }, sizes, what, { w: innerWidth, h: innerHeight });
      say.style.maxWidth = `${sizes.find((x) => x.w === o.say.w)?.m ?? 336}px`; tight(say); el.dataset.to = o.way; el.style.setProperty('--s', String(o.size)); el.style.visibility = 'visible'; el.style.transform = `translate(${Math.round(o.tip.x)}px, ${Math.round(o.tip.y)}px)`; say.style.transform = `translate(${Math.round(o.say.x) - Math.round(o.tip.x)}px, ${Math.round(o.say.y) - Math.round(o.tip.y)}px)`;
    };
    const t = setInterval(put, 80); return () => clearInterval(t);
  }, [at, line]);
  return <div class={`cq-hand ${still() ? 'still' : ''}`} ref={box} style={{ visibility: 'hidden' }}><i dangerouslySetInnerHTML={{ __html: HAND }} /><p role="status"><span>{line}.</span></p></div>;
}
