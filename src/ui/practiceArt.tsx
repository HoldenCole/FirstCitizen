// What the lessons are drawn with (R749): the pictures of the wars themselves (warField.tsx, warSiege.tsx, warSea.tsx, rankArt.ts), each
// cut to the part that is wanted. Nothing is drawn twice: a sign looks here as it will look in a war.
import { useMemo } from 'preact/hooks';
import type { Acies } from '../engine/acies';
import { specimen, type Signed, type Subject } from '../engine/conquest/drill';
import type { Navalia } from '../engine/navalia';
import type { Obsidio } from '../engine/obsidio';
import { newOrdo, type Ordo } from '../engine/ordo';
import type { Pugna } from '../engine/pugna';
import type { StageView } from '../engine/stage';
import type { GameState } from '../engine/types';
import { planOf } from './fieldArt';
import { Board } from './fieldGame';
import { groundOf } from './siegeArt';
import { FieldPicture } from './warField';
import { IDLE } from './warPlay';
import { RANK, rankBack, rankFront } from './rankArt';
import { SeaPicture, seaPlan } from './warSea';
import { layOf, SiegePicture } from './warSiege';

export const COLOURS = { '--cq-us': '#a3301f', '--cq-us-dark': '#e0694f', '--cq-him': '#27466f', '--cq-him-dark': '#8eabd6' } as Record<string, string>;
const LOOKS = { punic: 'punic', host: 'tribes', riders: 'riders', mailed: 'mailed', pikes: 'pikes', hillmen: 'hillmen', romans: 'romans', slaves: 'slaves' } as const, TOWNS = { bold: 'tribes', stubborn: 'pikes', cunning: 'punic', many: 'pikes', romans: 'romans', host: 'tribes', punic: 'punic' } as const;
type Any = Acies | Obsidio | Navalia;
export function lookOf(k: Signed, x: Any): Pugna['look'] { return (k === 'field' ? { ground: (x as Acies).land.includes('ford') ? 'river' : (x as Acies).land.includes('wood') ? 'forest' : (x as Acies).land.some((l) => l !== 'open') ? 'hills' : 'plain', foe: LOOKS[(x as Acies).style], us: 'romans', year: -210 } : { ground: 'walls', foe: k === 'sea' ? 'punic' : TOWNS[(x as Obsidio).way], us: 'romans', year: -210 }) as Pugna['look']; }
export const VIEW = { kind: 'battle', step: 2, of: 3, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'line', groups: [], says: '', look: { ground: 'plain', foe: 'tribes', us: 'romans', age: 'manipular', set: 'forum', rite: 'plain', winter: false, elephants: false, horse: true, woman: false, burns: false, year: -210 } } as unknown as StageView;

type Core = [number, number, number, number];
/** The other side as it can be seen, with these signs over its bodies; `only`: no more of the picture than one of them. */
/** `near`: and only that body, without his own. */
export function SignsArt({ k, signs, only, near }: { k: Signed; signs: readonly string[]; only?: number; near?: boolean }) {
  const x = useMemo(() => specimen(k, signs), [k, signs.join()]), look = useMemo(() => lookOf(k, x), [x]);
  const p = useMemo(() => (k === 'sea' ? seaPlan(false) : planOf(3, false)), [k]), g = useMemo(() => groundOf(p, false), [p]), at = only ?? 0, L = layOf(g, k === 'out');
  const wide = (y: number, h: number, w = p.bw * 1.3): Core => (only === undefined ? [p.core[0], y, p.core[2], h] : [p.cx(at, true) - w / 2, y, w, h]);
  const core = k === 'field' ? (only === undefined ? wide(p.fy - p.bh / 2 - 74, p.bh + 118) : wide(p.fy - p.bh / 2 - 60, near ? p.bh + 120 : p.my - p.fy + p.bh + 100)) : k === 'sea' ? (only === undefined ? wide(p.fy - 112, 208) : wide(p.fy - 100, near ? 200 : p.my - p.fy + 190, p.bw * 1.5)) : k === 'out' ? wide(L.top - 58, L.foot - L.top + (only === undefined || near ? 92 : 300), g.half * 1.9) : only === undefined ? wide(L.camp - 58, 190) : wide(L.camp - 110, near ? 190 : L.top - L.camp + 220, g.half * 1.9);
  const art = k === 'field' ? <FieldPicture p={p} a={x as Acies} look={look} given={[]} sees={() => false} home={p.W / 2 + 170} show={IDLE} open={false} /> : k === 'sea' ? <SeaPicture p={p} n={{ ...(x as Navalia), plan: [] }} given={[]} show={IDLE} beat={0} open={false} /> : <SiegePicture g={g} o={{ ...(x as Obsidio), plan: [] }} look={look} given={[]} show={IDLE} beat={0} open={false} />;
  return <div class={`pr-art fg fg-on-${look.ground} ${k === 'sea' ? 'fg-sea' : ''}`} aria-hidden="true"><Board w={p.W} h={p.H} core={core} label="" art={art}>{null}</Board></div>;
}
/** the row of men: as it is given, or for the door, one arm up */
export function RankPicture({ o: given }: { o?: Ordo }) {
  const o = useMemo((): Ordo => { if (given) return given; const q = newOrdo({ rng: 11 } as GameState, { sword: 0.5, pull: 0.5, health: 90, tide: 0, names: ['Titus', 'Vibius'], standard: 0 }); q.foes.forEach((f, i) => { f.kind = i === 1 ? 'brute' : 'plain'; delete f.lure; delete f.at; delete f.eye; delete f.b; f.look = i === 1 ? 'raise' : i === 2 ? 'open' : 'ready'; if (i === 1) { f.at = 'me'; f.eye = ['me', 'left']; f.b = { me: 0.7, left: 0.3, right: 0 }; } }); return q; }, [given]);
  const art = useMemo(() => [rankBack(VIEW, 'pm'), rankFront(VIEW, o, 'pm')], [o]);
  return <div class="pr-art fg fg-rank" aria-hidden="true"><Board w={RANK.W} h={RANK.H} core={given ? [560, 200, 480, 420] : [668, 250, 270, 370]} label="" art={<><div class="fg-back" dangerouslySetInnerHTML={{ __html: art[0] }} /><div class="fg-front" dangerouslySetInnerHTML={{ __html: art[1] }} /></>}>{null}</Board></div>;
}
const SHOWN: Record<Signed, [string[], number]> = { field: [['', 'close', ''], 1], out: [['', 'torches', ''], 1], in: [['', 'ladders', ''], 1], sea: [['', '', 'oars', '', ''], 2] };
export const SubjectArt = ({ k }: { k: Subject }) => (k === 'rank' ? <RankPicture /> : <SignsArt k={k} signs={SHOWN[k][0]} only={SHOWN[k][1]} />);
