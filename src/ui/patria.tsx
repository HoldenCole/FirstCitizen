// Two pages of a new life (R870): the map on which a man is born, and what one would ask about his family. The towns and the
// answers are in data/origines.ts; what they do is engine/origoState.ts and engine/origo.ts.
import { useState } from 'preact/hooks';
import { BOYS, bornThere, FATHERS, familyThere, KIN_OF, LEFT, PATRIA_BY_ID, patriaeIn, STAT_ORDER, usualPatria, type Left, type Patria } from '../data/origines';
import { LAKES_PATH, LAND_PATH, project } from '../data/mapPath';
import { orphansHouse, TOOK, TOOKS, WHY, WHYS, type Took } from '../data/solus';
import { comesOf, giftsFrom, giftWords, wasLeft, type Origin } from '../engine/origoState';
import type { Background, StatKey } from '../engine/types';

/** Whose son he can be if he is born there: the birth he has, if it can be; else the nearest that can. */
export function birthFor(p: Patria, bg: Background, year: number, offered: readonly Background[]): Background {
  return [bg, ...(p.allied && year < -89 ? ['socius' as const] : []), 'nobilis' as const, ...offered].find((b) => offered.includes(b) && bornThere(p, b, year)) ?? bg;
}
/** Where he is born, if his birth was changed after the place. */
export const placeFor = (id: string, bg: Background, year: number, auxLevy?: string): string => (PATRIA_BY_ID[id] && bornThere(PATRIA_BY_ID[id], bg, year) ? id : usualPatria(bg, year, auxLevy));

/** On which side of its mark each name is written, so that no two lie on each other. */
const SIDE: Record<string, 'l' | 'r' | 't' | 'b'> = { roma: 'l', arpinum: 't', bovianum: 'r', capua: 'l', puteoli: 'l', pompeii: 'b', londinium: 'l', colonia: 'r', lugdunum: 'l', narbo: 'l', tarraco: 'b', italica: 'b', utica: 'l', carthago: 'b', syracusae: 'r', athenae: 'l', ephesus: 'r', antiochia: 'l', alexandria: 'l', sirmium: 'r', mediolanum: 'r', arretium: 'r', tarentum: 'r' };
const box = (w: number, n: number, e: number, s: number): [number, number, number, number] => { const [x0, y0] = project(w, n), [x1, y1] = project(e, s); return [x0, y0, x1 - x0, y1 - y0]; };
const ITALY = box(7.6, 46.1, 18.4, 39.7), WHOLE = box(-10.5, 53.4, 38.5, 29.6);

function BirthMap({ towns, at, pick }: { towns: Patria[]; at: Patria; pick: (id: string) => void }) {
  const [wide, setWide] = useState(at.kind === 'province'), whole = at.kind === 'province' || wide;
  const v = whole ? WHOLE : ITALY, u = Math.max(v[2] / 620, v[3] / 300); // one unit of the drawing as it is seen
  // Italy, small on the map of the world, shows the city and what is chosen
  const shown = towns.filter((p) => whole ? p.kind !== 'italy' || p.id === at.id || p.id === 'mediolanum' : p.kind !== 'province');
  return (
    <figure class="ng-map">
      <svg viewBox={v.join(' ')} role="group" aria-label={whole ? 'The towns of the Roman world' : 'The towns of Italy'} preserveAspectRatio="xMidYMid meet">
        <path class="ng-land" d={LAND_PATH} stroke-width={0.8 * u} /><path class="ng-lake" d={LAKES_PATH} />
        {shown.map((p) => {
          const [x, y] = project(p.lon, p.lat), on = p.id === at.id, side = SIDE[p.id] ?? 'r', d = 9 * u;
          return (
            <g key={p.id} class={`ng-town ${on ? 'on' : ''}`} onClick={() => pick(p.id)}>
              <circle cx={x} cy={y} r={15 * u} class="ng-hit" /><circle cx={x} cy={y} r={(on ? 6 : 3.6) * u} />
              <text font-size={(on ? 16 : 13.5) * u} stroke-width={3.4 * u} x={x + (side === 'l' ? -d : side === 'r' ? d : 0)} y={y + (side === 't' ? -d : side === 'b' ? d + 9 * u : 4.5 * u)} text-anchor={side === 'l' ? 'end' : side === 'r' ? 'start' : 'middle'}>{p.name}</text>
            </g>
          );
        })}
      </svg>
      <figcaption><button class="linkish small" onClick={() => { if (whole && at.kind === 'province') pick('roma'); setWide(!whole); }}>{whole ? 'Show Italy' : 'Show the whole world'}</button></figcaption>
    </figure>
  );
}

export function PlacePage({ year, bg, id, offered, set }: { year: number; bg: Background; id: string; offered: readonly Background[]; set: (id: string, bg: Background) => void }) {
  const towns = patriaeIn(year), p = PATRIA_BY_ID[id], pick = (x: string) => set(x, birthFor(PATRIA_BY_ID[x], bg, year, offered));
  const row = (x: Patria) => (
    <button class={x.id === id ? 'sel' : ''} aria-pressed={x.id === id} key={x.id} onClick={() => pick(x.id)}>
      <b>{x.name}</b>{x.allied && year < -89 && <span>allies, not citizens yet</span>}
    </button>
  );
  return (
    <div class="ng-two">
      <div class="ng-list ng-places">
        {towns.filter((x) => x.kind === 'city').map(row)}
        <h3>In Italy</h3>{towns.filter((x) => x.kind === 'italy').map(row)}
        <h3>Over the sea and the Alps</h3>{towns.filter((x) => x.kind === 'province').map(row)}
      </div>
      <div class="ng-tell">
        <BirthMap towns={towns} at={p} pick={pick} />
        <h2>{p.name}</h2>
        <p class="ng-lead">{p.where}</p>
        <p>{p.say}</p>
        <p class="ng-does">{comesOf(p, bg, year)}.{p.kind === 'city' ? '' : ' You can go back there, and what happens to it will reach you.'}</p>
      </div>
    </div>
  );
}

function Ask<K extends string>({ ask, rows, at, set, gift }: { ask: string; rows: [K, { say: string; more: string }][]; at?: K; set: (k?: K) => void; gift?: (k: K) => string }) {
  return (
    <section class="ng-ask">
      <h3>{ask}</h3>
      <div role="group" aria-label={ask}>
        {rows.map(([k, x]) => (
          <button class={`ng-answer ${at === k ? 'on' : ''}`} aria-pressed={at === k} key={k} onClick={() => set(at === k ? undefined : k)}>
            <b>{x.say}</b><span>{x.more}</span>{gift && <em>{gift(k)}</em>}
          </button>
        ))}
      </div>
    </section>
  );
}

/** What would be asked at any dinner: what his father was, what he was like as a boy, and what he was left. */
export function FamilyQuestions({ year, bg, of, boy, set }: { year: number; bg: Background; of: Origin; /** he begins as a boy */ boy?: boolean; set: (o: Partial<Origin>) => void }) {
  const kin = KIN_OF[bg], one = (k: StatKey): string => giftWords({ [k]: 1 }), there = of.patria ? familyThere(PATRIA_BY_ID[of.patria], bg, year) : '';
  const rows = <T extends { say: string; more: string }>(x: Record<StatKey, T>): [StatKey, T][] => STAT_ORDER.map((k) => [k, x[k]]);
  const father = bg === 'heir' ? rows(FATHERS[kin]).map(([k, x]): [StatKey, { say: string; more: string }] => [k, HEIRS_FATHER[k] ?? x]) : rows(FATHERS[kin]);
  return (
    <div class="ng-family">
      {there && <p class="ng-lead">{there}</p>}
      {of.alone && <Ask ask="What became of them?" rows={WHYS.map((k) => [k, WHY[k]])} at={of.alone} set={(alone) => set({ alone: alone ?? of.alone })} />}
      {of.alone && <Ask ask={boy ? 'Who took you in?' : 'Who had you, after that?'} rows={TOOKS.map((k) => [k, { say: TOOK[k].say, more: !boy ? TOOK[k].was : k === 'house' ? orphansHouse(year) : TOOK[k].more }])} at={of.took} set={(took) => set({ took })} gift={(k: Took) => (boy ? TOOK[k].gets : TOOK[k].got)} />}
      <Ask ask={kin === 'slave' ? 'What did you do in your master\'s house?' : bg === 'heir' ? 'What is your father known for?' : 'What was your father?'} rows={father} at={of.father} set={(father) => set({ father })} gift={one} />
      <Ask ask="What sort of boy were you?" rows={rows(BOYS)} at={of.boy} set={(boy) => set({ boy })} gift={one} />
      {wasLeft(bg) && !of.alone && <Ask ask="What did he leave you, besides what you can count?" rows={Object.entries(LEFT) as [Left, { say: string; more: string }][]} at={of.left} set={(left) => set({ left })} />}
      <p class="small muted">Leave a question open, and fate will answer it.{of.alone ? ' What became of them will come back to you, some day.' : wasLeft(bg) ? ' What he left you will come back to you, some day.' : ''}</p>
    </div>
  );
}
/** An heir's father is alive, and may hear. */
const HEIRS_FATHER: Partial<Record<StatKey, { say: string; more: string }>> = {
  oratory: { say: 'He speaks', more: 'People who have no business in the Senate stand at the door to hear him.' },
  martial: { say: 'He fights', more: 'He has one scar that he will tell you about, and two that he will not.' },
  stewardship: { say: 'He understands money', more: 'He can look at a field and tell you what it owes.' },
  learning: { say: 'He reads', more: 'He has to be told that dinner is ready, and then that it is cold.' },
  intrigue: { say: 'Nobody can say quite what for', more: 'Men come late, by the garden, and go away looking easier.' },
};
/** What the answers come to, for the last page. */
export function familyWords(bg: Background, o: Origin): string {
  const kin = KIN_OF[bg], low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const said = [o.father ? (kin === 'slave' ? FATHERS[kin][o.father].say : `Your father: ${low((bg === 'heir' && HEIRS_FATHER[o.father]?.say) || FATHERS[kin][o.father].say)}`) : '', o.boy ? `You: ${low(BOYS[o.boy].say)}` : '', wasLeft(bg) && !o.alone && o.left ? `He left you ${low(LEFT[o.left].say)}` : ''].filter(Boolean);
  return said.length ? `${said.join('. ')}.` : 'The rest as fate wills.';
}
/** ...and what became of them, for a man with nobody. */
export const aloneWords = (o: Origin): string => (o.alone ? ` When you were a boy ${WHY[o.alone].was}${o.took ? `, and ${TOOK[o.took].done}` : ''}.` : '');
export const giftLine = (o: Origin): string => giftWords(giftsFrom(o));
