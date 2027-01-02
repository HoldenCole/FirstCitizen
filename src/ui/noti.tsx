// The people of a boyhood on his own page (R887; the rules are engine/noti.ts): what each of them is up to this month, answered in one
// press and read where it stands, and under it those who know him, with what they will do for him.
import { useState } from 'preact/hooks';
import { BOON_SAYS, OLDER, WHO, type Gain, type Role } from '../data/noti';
import type { Spot } from '../data/vicus';
import { answerDay, askFavour, bondOf, bondSays, dayOf, favourOf, favourShut, fill, hisStreet, known, nameOf, personOf, waysOdds, wayShut, worthNow } from '../engine/noti';
import * as fx from '../engine/effects';
import { nPoints, PUSH } from '../engine/puncta';
import { goOf, goShut } from '../engine/incepta';
import { hasAtrium } from '../engine/house';
import { age, player, STAT_NAMES } from '../engine/util';
import type { GameState, Person } from '../engine/types';
import type { Vicus } from '../engine/vicusState';
import { Face, facesShown, oddsClass, pct, Portrait } from './common';
import { play } from './sound';
import { store } from './store';
import { placePlate } from './vicusArt';

const cap = (t: string): string => t.replace(/^./, (c) => c.toUpperCase());
/** One who is only a name in his street has a face all the same: always the one that goes with the name, and as much older as he is. */
const sitter = (s: GameState, v: Vicus, r: Role): Person => stranger(s, `noti:${r}:${nameOf(s, v, r)}`, nameOf(s, v, r), OLDER[r] ?? 0, r === 'puella' || r === 'copa', bondOf(v, r) * 8);
export function stranger(s: GameState, id: string, n: string, older: number, f = false, opinion = 20): Person {
  return { id, praenomen: n, nomen: '', gender: f ? 'f' : 'm', birthYear: player(s).birthYear - older, birthMonth: 0, familyId: '', alive: true, stats: { oratory: 5, martial: 5, intrigue: 5, stewardship: 5, learning: 5 }, traits: [], faction: 'none', dignitas: 0, health: 80, childrenIds: [], opinion, offices: [], senator: false, ambition: 0 } as unknown as Person;
}
const SPOT: Partial<Record<Spot, string>> = { circus: 'By the Circus', bridge: 'At the river', steps: 'On the temple steps', shop: 'At the corner', lane: 'In the lane', stair: 'At your door', yard: 'In the yard', forum: 'In the Forum', fountain: 'At the fountain', store: 'At the old storehouse', fig: 'At the crossing', cook: 'By the cook-shop', hill: 'Over the roofs', bricks: 'At the new block', campus: 'On the Campus' };
/** Who it is, in two or three words, as it is said of him here. */
const whoIs = (s: GameState, v: Vicus, r: Role): string => (r === 'puella' && hasAtrium(s) ? 'from the house next door' : r === 'puer' && personOf(s, v, r) && (s.player.friends ?? []).includes(personOf(s, v, r)!.id) ? 'your friend' : WHO[r]);
function Likeness({ s, v, r, w }: { s: GameState; v: Vicus; r: Role; w: number }) {
  const p = personOf(s, v, r); if (!facesShown()) return p ? <Portrait p={p} s={s} tiny /> : null;
  return p ? <button class="vn-face" aria-label={nameOf(s, v, r)} onClick={() => store.showPerson(p.id)}><Face p={p} s={s} w={w} close /></button> : <span class="vn-face" aria-hidden="true"><Face p={sitter(s, v, r)} s={s} w={w} close /></span>;
}
/** What is to be had from it, for the line that comes up over the choice. */
export function worth(s: GameState, v: Vicus, r: Role, g0: Gain | undefined, whole = false): string {
  const g = whole ? g0 : worthNow(v, g0); if (!g) return 'nothing';
  const n = (x: number) => `${x < 0 ? '−' : '+'}${Math.abs(x)}`, out = [...(g.b ? [`${nameOf(s, v, r)} ${n(g.b)}`] : []), ...Object.entries(g.o ?? {}).map(([k, d]) => `${nameOf(s, v, k as Role)} ${n(d!)}`), ...(g.up ? [`+1 ${STAT_NAMES[g.up]}`] : []), ...(['money', 'health', 'popularity', 'dignitas', 'influence', 'stress'] as const).filter((k) => g[k]).map((k) => `${k} ${n(g[k]!)}`), ...(g.x ? [BOON_SAYS[g.x]] : []), ...(g.gone ? ['he leaves your band'] : [])];
  return out.join(', ') || 'nothing';
}

/** One thing that came of it, in the colour of good news or of bad: less strain is good news. */
export const got = (f: string) => <i key={f} class={/[−-]\d/.test(f) === /stress/i.test(f) ? 'up' : 'down'}>{cap(f)}</i>;
/** Is there anything on his page that can go wrong, and that he could put more into? */
export const risky = (s: GameState): boolean => { const v = hisStreet(s); return !!v && (!!v.noti?.now.some((a) => !a.r && dayOf(a.id).ways.some((w) => w.p !== undefined && !wayShut(s, w))) || !!v.work?.now.some((w) => !goShut(s, w) && goOf(w).p !== undefined)); };
/** How hard he tries the next thing that can go wrong: said once, for everything on the page (R904: what he asks of his people too). */
export const Trying = ({ by, most, set }: { by: number; most: number; set: (n: number) => void }) => <p class="act-push vn-push" role="group" aria-label="How hard you try"><span>How hard you try:</span>{Array.from({ length: most + 1 }, (_, i) => <button key={i} aria-pressed={by === i} class={by === i ? 'on' : ''} data-tip={i ? 'For the next thing that can go wrong: it costs the points, and is likelier.' : undefined} onClick={() => set(i)}>{i ? `${nPoints(i)} more` : 'as you are'}</button>)}</p>;

export function About({ s, by, done }: { s: GameState; by: number; done: () => void }) {
  const v = hisStreet(s), n = v?.noti; if (!v || !n?.now.length) return null;
  return <section class="vn" aria-label="Who is about">
      <h3>Who is about</h3>
      <div class="vn-row">{n.now.map((a) => {
        const d = dayOf(a.id), via = d.who === 'via';
        return <article key={a.id} class={`vn-one${a.r ? ' done' : ''}`}>
          {via ? <span class="vn-place" aria-hidden="true" dangerouslySetInnerHTML={{ __html: placePlate({ spot: d.at as Spot, own: 0, raid: false, me: false, ours: 0 }) }} /> : <Likeness s={s} v={v} r={d.who} w={78} />}
          <div class="vn-what">
            <h4>{via ? SPOT[d.at as Spot] : cap(nameOf(s, v, d.who))}{!via && <span>{whoIs(s, v, d.who)}{personOf(s, v, d.who) && d.who === 'puer' ? `, ${age(s, personOf(s, v, d.who)!)}` : ''}</span>}</h4>
            {a.r ? <p class="vn-came" role="status">{a.r}{a.f?.length ? <span class="vn-got">{a.f.map(got)}</span> : null}</p>
              : <><p>{fill(s, v, d.text)}</p><div class="vn-ways">{d.ways.map((w, i) => {
                const p = fx.withPush(by * PUSH, () => waysOdds(s, w)), why = wayShut(s, w), tip = why ?? (p === undefined ? cap(worth(s, v, d.who, w.g)) : `If it goes well: ${worth(s, v, d.who, w.g)}. If not: ${worth(s, v, d.who, w.bg)}.`);
                return <button key={i} aria-disabled={!!why} data-tip={tip} onClick={() => { if (why) return; if (answerDay(s, a.id, i, by)) { if (p !== undefined) done(); play('choose'); store.commit(); } }}>{fill(s, v, w.say)}{p !== undefined && <b class={oddsClass(p)}>{pct(p)}</b>}</button>; })}</div></>}
          </div>
        </article>; })}</div>
    </section>;
}
export function Known({ s }: { s: GameState }) {
  const v = hisStreet(s), [told, setTold] = useState<{ r: Role; t: string; n: number }>(); if (!v?.noti) return null;
  const n = v.noti, folk = known(s, v), said = told?.n === n.n ? told : undefined; if (!folk.length) return null;
  return <section class="vk" aria-label="Who knows you">
      <h3>Who knows you</h3>
      <div class="vk-row">{folk.map((r) => {
        const b = bondOf(v, r), f = favourOf(v, r), why = f && favourShut(s, v, r);
        return <div key={r} class="vk-one"><Likeness s={s} v={v} r={r} w={40} /><p><b>{cap(nameOf(s, v, r))}</b> <span>{bondSays(b)}</span>
          {said?.r === r ? <em role="status">{said.t}</em> : f ? <button class="linkish" aria-disabled={!!why} data-tip={why ?? cap(worth(s, v, r, f.g)) + (f.p ? `: ${pct(f.p)}` : '') + `. ${cap(nameOf(s, v, r))} −1`} onClick={() => { if (why) return; const t = askFavour(s, r); if (t) { setTold({ r, t, n: n.n }); play('choose'); store.commit(); } }}>{f.name}</button> : null}</p></div>; })}</div>
    </section>;
}
