// What he is working on (R891; the rules are engine/incepta.ts): two things at a time on his own page, each with its picture, how far he
// is, what it will be worth, and the next thing to do about it, in one press.
import { goAt, goCost, goOdds, goOf, goShut, inceptumOf } from '../engine/incepta';
import * as fx from '../engine/effects';
import { fill, hisStreet } from '../engine/noti';
import { nPoints, PUSH } from '../engine/puncta';
import type { GameState } from '../engine/types';
import { oddsClass, pct } from './common';
import { worth } from './noti';
import { play } from './sound';
import { store } from './store';
import { placePlate } from './vicusArt';

const cap = (t: string): string => t.replace(/^./, (c) => c.toUpperCase());
export function Works({ s, by, done }: { s: GameState; by: number; done: () => void }) {
  const v = hisStreet(s), now = v?.work?.now; if (!v || !now?.length) return null;
  return <section class="vn" aria-label="What you are working on">
    <h3>What you are working on</h3>
    <div class="vn-row">{now.map((w) => {
      const d = inceptumOf(w), g = goOf(w), why = goShut(s, w), p = fx.withPush(by * PUSH, () => goOdds(s, g));
      return <article key={w.id} class={`vn-one${w.over ? ' done' : ''}`}>
        <span class="vn-place" aria-hidden="true" dangerouslySetInnerHTML={{ __html: placePlate({ spot: d.at, own: 0, raid: false, me: false, ours: 0 }) }} />
        <div class="vn-what">
          <h4>{fill(s, v, d.name)}<span class="vc-dots" role="img" aria-label={`${w.at} of 5`}>{d.goes.map((_, i) => <i key={i} class={i < w.at ? 'on' : ''} />)}</span></h4>
          <p class={w.said ? 'vn-came' : ''} role={w.said ? 'status' : undefined}>{w.said ?? fill(s, v, d.why)}{w.f?.length ? <span class="vn-got">{w.f.map((f) => <i key={f}>{cap(f)}</i>)}</span> : null}</p>
          {!w.over && <><p class="al-next">In the end: {worth(s, v, d.who ?? 'via', d.g, true)}.</p>
            <div class="vn-ways"><button aria-disabled={!!why} data-tip={why ?? (p === undefined ? undefined : 'If it goes wrong, you try again next month.')} onClick={() => { if (why) return; const r = goAt(s, w.id, by); if (r) { if (p !== undefined) done(); play(r.over ? 'victory' : 'choose'); store.commit(); } }}>{fill(s, v, g.say)}<b>{nPoints(goCost(w))}</b>{p !== undefined && <b class={oddsClass(p)}>{pct(p)}</b>}</button></div></>}
        </div>
      </article>; })}</div>
  </section>;
}
