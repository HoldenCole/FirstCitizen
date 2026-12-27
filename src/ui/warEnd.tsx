// The end of a war as a picture and a story (R737): the triumph at Rome, or the entry through the other side's gate, or the
// flight at nightfall with the town burning behind; the battles in their order, and what became of the men who led.
import { useEffect, useMemo } from 'preact/hooks';
import type { StageView } from '../engine/stage';
import { seatOf } from '../engine/conquest/rules';
import { armiesOf, other, placeOf, sideOf, war, type Conquest } from '../engine/conquest/state';
import { chiefArt, manArt } from './conquestArt';
import { stagePlate } from './stageArt';
import { country, type LookOf } from './stageBattle';
import * as F from './stageFigures';
import { Cast, falling, H, W } from './stageKit';
import { drawn, hatch, line, n, rect, series } from './titleScene';
import { asPlate, plate } from './warLand';
import { fallen } from './warMen';
import { chiefFace, ChiefFace, facesHere, rgbOf } from './warScene';
import { duxFace } from './conquestDux';
import { cue, useBed } from './warSound';
import { beside, deedsOf, fates, lineOf } from './warStory';
import { burning, gate, stretch, tower, town, wallKind } from './warWalls';

const lookOf = (c: Conquest, sky: string): LookOf => { const w = war(c), he = sideOf(c, other(c.me)); return { ground: placeOf(c, seatOf(c, other(c.me))).dry ? 'desert' : 'open', foe: he.look, ...(he.folk ? { folk: he.folk } : {}), age: w.age, year: w.year, sky, set: 'forum', rite: 'plain', winter: false, elephants: he.look === 'punic', horse: false, woman: false, burns: false } as unknown as LookOf; };
const sheet = (c: Cast, body: string, cls = ''): string => plate(cls, c.defs() + body);
/** the last bands of a side, to be drawn as they march */
const bandsLeft = (c: Conquest, mine: boolean): { k: 'foot' | 'guard' | 'horse' | 'light' | 'beasts'; name?: string }[] => { const l = armiesOf(c, mine ? c.me : other(c.me)).flatMap((a) => a.units); return l.length ? l : [{ k: 'foot' }, { k: 'foot' }, { k: 'horse' }]; };

/** Which picture a war ends with. Nobody had a triumph over Romans. */
export const endKind = (c: Conquest): 'triumph' | 'entry' | 'flight' => (c.won !== c.me ? 'flight' : sideOf(c, c.me).look === 'romans' && sideOf(c, other(c.me)).look !== 'romans' && deedsOf(c).some((d) => d.won) /* nor for a war without a battle (R840) */ ? 'triumph' : 'entry');
export function endPlate(c: Conquest): string {
  const kind = endKind(c), he = other(c.me), own = kind === 'flight' || c.towns[seatOf(c, he)]?.owner !== c.me /* his town never fell: they come home */, at = seatOf(c, own ? c.me : he), seat = placeOf(c, at), lost = deedsOf(c).some((d) => !d.won), key = 'we';
  if (kind === 'triumph') return asPlate(stagePlate({ kind: 'triumph', step: 2, of: 3, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'crowd', groups: [], says: '', look: lookOf(c, 'clear') } as unknown as StageView, key));
  const cast = new Cast(key), r = series(Math.abs(war(c).year) * 3 + 11), k = wallKind({ name: seat.name, look: sideOf(c, own ? c.me : he).look }), side = c.me, man = (u: { k: Parameters<typeof manArt>[2]; name?: string }) => () => manArt(c, side, u.k, u.name);
  let o = country(lookOf(c, kind === 'flight' ? 'dusk' : 'clear'), r, cast);
  const walls = (x: number, foot: number, s: number, fire: boolean) => `<g transform="translate(${x} ${foot}) scale(${s})">${town(k, -270, 270, -84, 7, seat.name, false, war(c).year)}${stretch(k, 0, 270, 0, 92, 5)}${gate(k, 0, 0, 92)}${[-250, -92, 92, 250].map((a) => tower(k, a, 4, 92, 27)).join('')}${fire ? burning(-130, -96, 1.7, 1) + burning(70, -120, 2.1, 3) + burning(190, -92, 1.4, 5) : ''}</g>`;
  if (kind === 'entry') {
    o += walls(1080, 420, 1.62, false);
    // the road to the gate, those who stand beside it, and the men who come in
    o += drawn(`M1030 420C900 470 640 520 300 ${H}H1300C1240 540 1150 470 1130 420Z`, 'stone', 1.2) + hatch(`M1030 420C900 470 640 520 300 ${H}H520C760 530 960 470 1056 420Z`, 'h2', 0.5);
    for (let i = 0; i < 24; i++) { const left = i % 2, t = (i >> 1) / 12, x = left ? 980 - t * 620 : 1196 + t * 250, y = 436 + t * 120; o += cast.put(`on${i % 8}`, () => (i % 4 < 2 ? F.citizen({ cloth: (['toga2', 'roof', 'hill', 'edge'] as const)[(i >> 1) % 4], arm: i % 8 < 4 ? 'up' : 'fold' }) : F.woman({ cloth: (['edge', 'roof', 'toga2', 'hill'] as const)[(i >> 1) % 4], arm: i % 8 < 4 ? 'up' : undefined })), x + (r() - 0.5) * 26, y, 0.54 + t * 0.5, !left); }
    const l = bandsLeft(c, true).slice(0, 10); let men = ''; l.forEach((u, i) => { const t = i / l.length, x = 960 - t * 560, y = 470 + t * 98; for (let q = 0; q < (u.k === 'horse' ? 2 : u.k === 'beasts' ? 1 : 3); q++) men += cast.put(`e${u.k}${(u.name ?? '').length}`, man(u), x - q * (u.k === 'horse' ? 56 : 30) * (0.8 + t * 0.5), y + (q % 2) * 10, (u.k === 'beasts' ? 1.1 : 0.86) * (0.8 + t * 0.55)); if (i % 3 === 1) men += cast.put('sign', () => F.banner('cq-mine'), x - 12, y - 16, 0.9 * (0.8 + t * 0.5)); });
    o += men + cast.put('chief', () => chiefArt(c, side), 1000, 548, 1.86);
    let petals = ''; for (let i = 0; i < 60; i++) petals += `M${n(420 + r() * 860)} ${n(330 + r() * 240)}l${n(3 + r() * 3)} ${n(2 - r() * 4)}`; o += line(petals, 3, 0.9, 'gold');
    return sheet(cast, o);
  }
  // the flight: the town burns against the last light, and what is left of the army goes the other way
  o += walls(1200, 398, 0.95, c.towns[at]?.owner !== c.me); const l = bandsLeft(c, true).slice(0, 5); let men = '';
  l.forEach((u, i) => { for (let q = 0; q < (u.k === 'horse' ? 1 : 3); q++) { const x = 640 + i * 108 + q * 38 + (r() - 0.5) * 24, y = 440 + (i % 3) * 22 + r() * 16; men += cast.put(`r${u.k}${(u.name ?? '').length}`, () => F.g(manArt(c, side, u.k, u.name), 'rotate(9)'), x, y, 0.82 + (i % 3) * 0.1, true); } });
  o += `<g transform="scale(2.1)">${!lost ? '' : fallen({ look: sideOf(c, side).look, year: war(c).year, side: 'our' }, Array.from({ length: 26 }, () => ({ x: (420 + r() * 960) / 2.1, y: (410 + r() * 180) / 2.1, v: r() })).sort((a, b) => a.y - b.y))}</g>` + men;
  // his standard, broken off and left in the ground
  o += F.g(line('M0 0L6 -92', 7) + line('M0 0L6 -92', 3.4, 1, 'roof') + line('M6 -92l-9 -9M6 -92l8 -12', 3), 'translate(1010 584) scale(1.3)') + F.g(F.banner('cq-mine'), 'translate(1170 598) rotate(-84) scale(1.35)') + cast.put('chief', () => F.g(chiefArt(c, side), 'rotate(4)'), 560, 566, 1.9, true) + drawn(rect(0, 612, W, 12), 'near', 0.5);
  return sheet(cast, o + (lookOf(c, '').winter ? falling('snow') : ''), 'st-sky-dusk');
}

/** The picture at the head of the page, with the name of the war over it. */
export function EndScene({ c }: { c: Conquest }) {
  const art = useMemo(() => endPlate(c), [c]), kind = endKind(c), s = sideOf(c, c.me), w = war(c), won = c.won === c.me;
  useBed(c.won === c.me ? 'won' : 'lost', sideOf(c, c.me).look);
  useEffect(() => { const t = setTimeout(() => cue('theme', sideOf(c, c.won ?? c.me).look), 2400); return () => clearTimeout(t); }, [c]);
  const face = useMemo(() => (c.dux?.role === 2 && !c.dux.fell ? duxFace(c, c.dux.name, won ? 1 : -1) : undefined) ?? chiefFace(s.general.name, s.look, w.year, rgbOf(s.colour), won ? 1 : -1), [c]);
  return <div class={`ws-scene ws-end-${kind}`}><div class={`ws-art fg${placeOf(c, seatOf(c, other(c.me))).dry ? ' fg-dry' : ''}`} dangerouslySetInnerHTML={{ __html: art }} />{facesHere() && <ChiefFace q={face} cls="ws-face mine" />}</div>;
}
/** The battles by number, as they are marked on the map beside them, and the men who led. */
export function Story({ c }: { c: Conquest }) {
  const l = deedsOf(c), f = fates(c).slice(0, 8), says = l.map((d) => lineOf(c, d)), nth = (i: number): string => ['', ', again', ', a third time', ', a fourth time', ', once more'][Math.min(4, says.slice(0, i).filter((x) => x === says[i]).length)];
  return <div class="ws-story">
    {l.length > 0 && <div><h2>Your battles</h2><ol>{l.slice(-9).map((d, k) => [d, Math.max(0, l.length - 9) + k] as const).map(([d, i]) => <li key={i} class={d.won ? 'won' : 'lost'} value={i + 1}><b>{says[i]}{nth(i)}</b> <span>turn {d.turn}{d.lost[0] || d.lost[1] ? `, bands lost ${d.lost[0]} to ${d.lost[1]}` : ''}</span></li>)}</ol></div>}
    <div><h2>Those who led</h2><ul>{f.map((x) => <li key={x.name + x.mine} class={x.mine ? 'mine' : 'his'}><b>{x.name}</b> <span>{x.here}</span>{x.truth && <small>In truth he {x.truth}.</small>}</li>)}</ul></div>
  </div>;
}
/** The war as it was, and beside each place what was made of it here (R792). */
export function AsItWas({ c }: { c: Conquest }) {
  const r = beside(c), yr = (y: number): string => (y < 0 ? `${-y} BC` : `AD ${y}`); if (!r) return null;
  return <div class="ws-real"><h2>The war as it was</h2><table><thead><tr><th scope="col">Then</th><th scope="col"><span class="sr-only">What happened</span></th><th scope="col">In your war</th></tr></thead>
      <tbody>{r.days.map((x) => <tr key={x.say}><th scope="row">{yr(x.year)}</th><td>{x.at && <b>{placeOf(c, x.at).name}. </b>}{x.say}</td><td data-good={x.good === undefined ? undefined : x.good ? 'yes' : 'no'}>{x.yours}</td></tr>)}</tbody></table><p>From {r.from}.</p></div>;
}
