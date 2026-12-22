// The Forum as an engraved plate: hills with the city climbing them, the buildings that stood in the year asked for, the
// pavement and the people on it. Drawn as the event panels are (ui/vignettes.ts): inked outlines, faces lit from the top
// left, cut lines for shade. Every colour is a name set in styles.css, so the dark theme is the same place by night,
// with lamps in the doors.
import type { ComponentChildren } from 'preact';

export type ForumKind = 'temple' | 'round' | 'basilica' | 'arch' | 'curia' | 'rostra' | 'portico' | 'column';
export const PLATE = { w: 760, h: 226, base: 176, hill: 106 };

const f1 = (v: number) => String(Math.round(v * 10) / 10);
const box = (x: number, y: number, w: number, h: number) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
/** a number from 0 to 1 that is always the same for the same place in the drawing */
const fixed = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

type Stuff = 'stone' | 'tufa' | 'mine';
const fillOf = (m: Stuff) => `url(#fa-${m})`;

function Stone({ d, m, cls = '' }: { d: string; m: Stuff; cls?: string }) {
  return <path d={d} fill={fillOf(m)} class={`fa-ink ${cls}`} />;
}
/** the shaded side of a block: short cuts of the burin down its right edge */
function Shade({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  let d = '';
  for (let i = 0; i < h / 2.2; i++) d += `M${f1(x + w)} ${f1(y + 1 + i * 2.2)}h${f1(-w * (0.55 + 0.45 * fixed(i + x)))}`;
  return <path d={d} class="fa-cut" />;
}
function Columns({ x, w, top, foot, n, m }: { x: number; w: number; top: number; foot: number; n: number; m: Stuff }) {
  const cw = Math.min(4.4, (w / n) * 0.46), step = (w - cw) / (n - 1);
  return <>{Array.from({ length: n }, (_, i) => {
    const cx = x + i * step;
    return (
      <g key={i}>
        <path d={`M${f1(cx)} ${f1(foot)}L${f1(cx + cw * 0.08)} ${f1(top + 3)}h${f1(cw * 0.84)}L${f1(cx + cw)} ${f1(foot)}Z`} fill={fillOf(m)} class="fa-ink thin" />
        <path d={box(cx - 0.7, top, cw + 1.4, 3)} fill={fillOf(m)} class="fa-ink thin" />
        <path d={`M${f1(cx + cw * 0.62)} ${f1(top + 4)}V${f1(foot - 1)}M${f1(cx + cw * 0.8)} ${f1(top + 4)}V${f1(foot - 1)}`} class="fa-cut" />
      </g>
    );
  })}</>;
}
/** a gable of tiles or a pediment, with its raking cornice */
function Gable({ x, y, w, h, m, tiles }: { x: number; y: number; w: number; h: number; m: Stuff; tiles?: boolean }) {
  const d = `M${f1(x)} ${f1(y)}L${f1(x + w / 2)} ${f1(y - h)}L${f1(x + w)} ${f1(y)}Z`;
  if (tiles) return <path d={d} fill="url(#fa-clay)" class="fa-ink" />;
  return (
    <g>
      <path d={d} fill={fillOf(m)} class="fa-ink" />
      <path d={`M${f1(x + 6)} ${f1(y - 1.6)}L${f1(x + w / 2)} ${f1(y - h + 3.4)}L${f1(x + w - 6)} ${f1(y - 1.6)}Z`} fill="var(--fa-deep)" class="fa-ink thin" />
      <circle cx={x + w / 2} cy={y - h * 0.38} r={Math.min(2.6, h * 0.16)} fill="var(--fa-gold)" class="fa-ink thin" />
      <path d={`M${f1(x + w / 2)} ${f1(y - h)}v-3.4M${f1(x + 0.6)} ${f1(y)}v-3M${f1(x + w - 0.6)} ${f1(y)}v-3`} class="fa-finial" />
    </g>
  );
}
const Door = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => <path d={box(x, y, w, h)} fill="url(#fa-door)" class="fa-ink thin" />;
/** a row of tiles seen from the side, ribbed */
function Tiles({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  let d = '';
  for (let i = 4; i < w - 2; i += 4) d += `M${f1(x + i)} ${f1(y)}l${f1(((w / 2 - i) / w) * h * 0.9)} ${f1(-h)}`;
  return <><path d={`M${f1(x)} ${f1(y)}l${f1(h * 0.5)} ${f1(-h)}h${f1(w - h)}l${f1(h * 0.5)} ${f1(h)}Z`} fill="url(#fa-clay)" class="fa-ink" /><path d={d} class="fa-cut" /></>;
}

/** One building, standing on `base`. */
export function ForumBuilding({ kind, x, w, base, m }: { kind: ForumKind; x: number; w: number; base: number; m: Stuff }) {
  switch (kind) {
    case 'temple': {
      const pod = 11, top = base - 60, n = Math.max(4, Math.min(8, Math.round(w / 7.5)));
      return (
        <g>
          <Stone d={box(x, base - pod, w, pod)} m={m} />
          <path d={`M${f1(x + w * 0.2)} ${base - 7.6}h${f1(w * 0.6)}M${f1(x + w * 0.2)} ${base - 4.2}h${f1(w * 0.6)}M${f1(x + w * 0.2)} ${base - pod}v${pod}M${f1(x + w * 0.8)} ${base - pod}v${pod}`} class="fa-cut" />
          <path d={box(x + 3, top + 5, w - 6, base - pod - top - 5)} fill="var(--fa-deep)" />
          <Door x={x + w / 2 - w * 0.09} y={base - pod - 26} w={w * 0.18} h={26} />
          <Columns x={x + 2} w={w - 4} top={top + 5} foot={base - pod} n={n} m={m} />
          <Stone d={box(x, top, w, 5)} m={m} />
          <Gable x={x - 2} y={top} w={w + 4} h={Math.min(17, w * 0.34)} m={m} />
          <Shade x={x + w - 4} y={base - pod + 1} w={4} h={pod - 2} />
        </g>
      );
    }
    case 'round': {
      const top = base - 42;
      return (
        <g>
          <Stone d={box(x, base - 7, w, 7)} m={m} />
          <path d={box(x + 4, top + 4, w - 8, 31)} fill="var(--fa-deep)" />
          <Door x={x + w / 2 - 3} y={base - 27} w={6} h={20} />
          <Columns x={x + 2} w={w - 4} top={top + 4} foot={base - 7} n={6} m={m} />
          <Stone d={box(x, top, w, 4)} m={m} />
          <path d={`M${f1(x - 1)} ${f1(top)}Q${f1(x + w * 0.2)} ${f1(top - 13)} ${f1(x + w / 2)} ${f1(top - 15)}Q${f1(x + w * 0.8)} ${f1(top - 13)} ${f1(x + w + 1)} ${f1(top)}Z`} fill="url(#fa-bronze)" class="fa-ink" />
          <path d={[0.2, 0.36, 0.64, 0.8].map((k) => `M${f1(x + w * k)} ${f1(top)}Q${f1(x + w * (0.5 + (k - 0.5) * 0.6))} ${f1(top - 9)} ${f1(x + w / 2)} ${f1(top - 15)}`).join('')} class="fa-cut" />
          <path d={`M${f1(x + w / 2)} ${f1(top - 16)}q-3 -5 1 -8q-1 4 3 5q3 3 -1 4`} class="fa-smoke" />
        </g>
      );
    }
    case 'basilica': case 'portico': {
      const top = base - 36, n = Math.max(5, Math.round(w / 9));
      return (
        <g>
          <Stone d={box(x, base - 4, w, 4)} m={m} />
          <path d={box(x + 2, top, w - 4, 32)} fill="var(--fa-deep)" />
          {kind === 'basilica' && <path d={Array.from({ length: n - 1 }, (_, i) => box(x + 5 + (i * (w - 8)) / (n - 1), base - 20, ((w - 8) / (n - 1)) * 0.5, 16)).join('')} fill="url(#fa-door)" />}
          <Columns x={x + 2} w={w - 4} top={top + 4} foot={base - 4} n={n} m={m} />
          <Stone d={box(x - 1, top, w + 2, 4)} m={m} />
          {kind === 'portico' ? <Tiles x={x - 1} y={top} w={w + 2} h={7} /> : (
            <>
              <Tiles x={x - 1} y={top} w={w + 2} h={6} />
              <Stone d={box(x + 7, top - 21, w - 14, 15)} m={m} />
              <path d={Array.from({ length: n - 1 }, (_, i) => { const wx = x + 10 + (i * (w - 23)) / (n - 2); return `M${f1(wx)} ${f1(top - 9)}v-5a1.6 1.6 0 0 1 3.2 0v5Z`; }).join('')} fill="url(#fa-door)" class="fa-ink thin" />
              <Tiles x={x + 5} y={top - 21} w={w - 10} h={9} />
            </>
          )}
          <Shade x={x + w - 6} y={top - (kind === 'basilica' ? 19 : 0) + 1} w={4} h={kind === 'basilica' ? 12 : 3} />
        </g>
      );
    }
    case 'arch': {
      const top = base - 56, r = w * 0.17, c = x + w / 2, small = w > 32;
      const way = (cx: number, rr: number, h: number) => `M${f1(cx - rr)} ${base}V${f1(base - h)}a${f1(rr)} ${f1(rr)} 0 0 1 ${f1(rr * 2)} 0V${base}Z`;
      return (
        <g>
          <Stone d={box(x, top + 13, w, 43)} m={m} />
          <Stone d={box(x - 1.5, top + 11, w + 3, 3)} m={m} />
          <Stone d={box(x, top, w, 11)} m={m} />
          <Stone d={box(x - 1.5, top - 2, w + 3, 3)} m={m} />
          <path d={`M${f1(x + 5)} ${top + 4}h${f1(w - 10)}M${f1(x + 5)} ${top + 6.6}h${f1(w - 10)}`} class="fa-cut" />
          <path d={way(c, r, 24)} fill="var(--fa-deep)" class="fa-ink thin" />
          {small && <path d={way(x + w * 0.16, w * 0.075, 16) + way(x + w * 0.84, w * 0.075, 16)} fill="var(--fa-deep)" class="fa-ink thin" />}
          <path d={`M${f1(x + w * 0.27)} ${base}V${top + 15}M${f1(x + w * 0.73)} ${base}V${top + 15}`} class="fa-cut" />
          <Shade x={x + w - 3.4} y={top + 16} w={3} h={38} />
          <path d={`M${f1(c - 9)} ${top - 2.4}v-4q2 -3.4 4 0q1.6 -3.8 3.6 0q1.6 -3.4 3.6 0q1.8 -2.4 3 0v4M${f1(c + 6.4)} ${top - 6}v-4.4`} class="fa-bronze" />
        </g>
      );
    }
    case 'curia': {
      const top = base - 50;
      return (
        <g>
          <Stone d={box(x, top, w, 50)} m={m} />
          <path d={[0, 1, 2, 3, 4].map((i) => `M${f1(x + 1)} ${f1(top + 8 + i * 8.4)}h${f1(w - 2)}`).join('')} class="fa-cut faint" />
          <path d={[0.22, 0.5, 0.78].map((k) => `M${f1(x + w * k - 2.4)} ${f1(top + 17)}v-6a2.4 2.4 0 0 1 4.8 0v6Z`).join('')} fill="url(#fa-door)" class="fa-ink thin" />
          <Door x={x + w / 2 - 4} y={base - 21} w={8} h={21} />
          <path d={`M${f1(x + w / 2)} ${base - 21}v21`} class="fa-cut" />
          <Stone d={box(x - 1.5, top - 3, w + 3, 4)} m={m} />
          <Gable x={x - 1.5} y={top - 3} w={w + 3} h={w * 0.27} m={m} tiles />
          <Shade x={x + w - 5} y={top + 2} w={4.4} h={46} />
        </g>
      );
    }
    case 'rostra': {
      const top = base - 17;
      return (
        <g>
          <path d={`M${f1(x)} ${base}V${top}H${f1(x + w)}V${base}Z`} fill={fillOf(m)} class="fa-ink" />
          <Stone d={box(x - 1.5, top - 2.4, w + 3, 3)} m={m} />
          {[0.16, 0.39, 0.62, 0.85].map((k) => <path key={k} d={`M${f1(x + w * k - 4)} ${f1(base - 10.4)}h4.6l4.6 -1.8l-2.4 2.6l2.4 1.4h-3.6l2.6 2.2h-8.2Z`} fill="url(#fa-bronze)" class="fa-ink thin" />)}
          <g transform={`translate(${f1(x + w * 0.52)} ${f1(top - 2.4)})`}><Man arm /></g>
          <path d={`M${f1(x + 5)} ${f1(top - 2.4)}v-12M${f1(x + w - 5)} ${f1(top - 2.4)}v-12`} class="fa-finial" />
          <circle cx={x + 5} cy={top - 16} r="2" class="fa-bronze" /><circle cx={x + w - 5} cy={top - 16} r="2" class="fa-bronze" />
        </g>
      );
    }
    default: return null;
  }
}

/** A man in a toga, his feet at the origin. */
function Man({ arm, dark }: { arm?: boolean; dark?: boolean }) {
  return (
    <g>
      <path d="M-2.3 0C-2.9 -4 -2.5 -7.6 -1.4 -8.6H1.4C2.6 -7.4 2.9 -3.8 2.3 0Z" fill={dark ? 'url(#fa-clay)' : 'var(--fa-toga)'} class="fa-ink thin" />
      <path d="M-1.6 -7.8Q0.6 -5 2 -1M-0.4 -8.2Q1.2 -6 2.3 -3.6" class="fa-cut" />
      {arm && <path d="M1.2 -7.8L4.4 -10.6" class="fa-arm" />}
      <circle cx="0" cy="-10.2" r="1.6" fill="var(--fa-skin)" class="fa-ink thin" />
    </g>
  );
}

/** How far the city has grown, from a few roofs under the kings to the crowded hills of the emperors. */
export const cityGrowth = (year: number): number => Math.max(0.12, Math.min(1, (year + 650) / 800));
const hillY = (x: number) => PLATE.hill + 6 + 12 * Math.sin(x / 118 + 0.7) + 5 * Math.sin(x / 41);

/** The houses on the hills behind, more and taller as the centuries pass. */
function City({ year, from, to }: { year: number; from: number; to: number }) {
  const g = cityGrowth(year);
  const out: ComponentChildren[] = [];
  for (let row = from; row < to; row++) {
    const n = Math.round(46 * g) + 4;
    for (let i = 0; i < n; i++) {
      const r = fixed(i * 3.1 + row * 71), x = 10 + ((i + 0.5 + (r - 0.5) * 0.7) / n) * (PLATE.w - 34);
      const tall = g > 0.6 && fixed(i + row * 13 + 5) > 0.72;
      const w = 9 + 8 * fixed(i * 7 + row), h = (tall ? 15 + 8 * g : 7 + 4 * r);
      const y = hillY(x) + row * 13 + 5;
      out.push(
        <g key={`${row}-${i}`}>
          <path d={box(x, y - h, w, h + 12)} fill="url(#fa-house)" class="fa-ink far" />
          <path d={`M${f1(x - 1)} ${f1(y - h)}l${f1(w * 0.3)} -4h${f1(w * 0.4 + 2)}l${f1(w * 0.3)} 4Z`} fill="url(#fa-clayfar)" class="fa-ink far" />
          <path d={(tall ? [0.25, 0.6] : [0.4]).flatMap((k) => (tall ? [4, 9, 14] : [4]).map((dy) => box(x + w * k, y - h + dy, 1.5, 2.2))).join('')} class={fixed(i * 11 + row) > 0.45 ? 'fa-lit' : 'fa-shut'} />
        </g>,
      );
    }
  }
  return <>{out}</>;
}

/** The plate: sky, hills, city, pavement and people, with whatever stands on it drawn by the caller in between. */
export function ForumPlate({ year, back, children }: { year: number; back?: ComponentChildren; children: ComponentChildren }) {
  const { w: W, h: H, base: B } = PLATE;
  const g = cityGrowth(year);
  let ridge = `M0 ${f1(hillY(0))}`;
  for (let x = 10; x <= W; x += 10) ridge += `L${x} ${f1(hillY(x))}`;
  const sky = Array.from({ length: 17 }, (_, i) => `M8 ${f1(9 + i * 5.2)}H${W - 8}`).join('');
  const joints = Array.from({ length: 26 }, (_, i) => { const t = (i - 12.5) / 12.5; return `M${f1(W / 2 + t * 390)} ${B}L${f1(W / 2 + t * 640)} ${H}`; }).join('');
  const crowd = Math.round(8 + 16 * g);
  return (
    <>
      <defs>
        {([['stone', 'stone'], ['tufa', 'tufa'], ['mine', 'mine'], ['clay', 'clay'], ['clayfar', 'clayfar'], ['bronze', 'bronze'], ['house', 'house'], ['door', 'door']] as const).map(([id, v]) => (
          <linearGradient key={id} id={`fa-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: `var(--fa-${v}-hi)` }} /><stop offset="1" style={{ stopColor: `var(--fa-${v}-lo)` }} /></linearGradient>
        ))}
        <linearGradient id="fa-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--fa-sky-hi)' }} /><stop offset="1" style={{ stopColor: 'var(--fa-sky-lo)' }} /></linearGradient>
        <linearGradient id="fa-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--fa-hill-hi)' }} /><stop offset="1" style={{ stopColor: 'var(--fa-hill-lo)' }} /></linearGradient>
        <linearGradient id="fa-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--fa-ground-hi)' }} /><stop offset="1" style={{ stopColor: 'var(--fa-ground-lo)' }} /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#fa-sky)" />
      <path d={sky} class="fa-sky" />
      <path d={`${ridge}V${B}H0Z`} fill="url(#fa-hill)" class="fa-ink far" />
      <City year={year} from={0} to={1} />
      {back}
      <City year={year} from={1} to={3} />
      <rect x="0" y={B} width={W} height={H - B} fill="url(#fa-ground)" />
      <path d={`${joints}M0 ${B + 11}H${W}M0 ${B + 26}H${W}`} class="fa-cut faint" />
      <path d={`M0 ${B}H${W}`} class="fa-line" />
      {children}
      {Array.from({ length: crowd }, (_, i) => {
        const x = 18 + ((i + 0.2 + 0.6 * fixed(i * 5 + 2)) / crowd) * (W - 36), y = B + 12 + (Math.abs(x - W / 2) < 52 ? 8 : 26) * fixed(i * 9 + 4); // nobody stands on the street's name
        return <g key={i} transform={`translate(${f1(x)} ${f1(y)}) scale(${f1(0.95 + (y - B) / 60)})`} pointer-events="none"><Man dark={fixed(i * 17) > 0.62} /></g>;
      })}
      <text x={W / 2} y={H - 8} text-anchor="middle" class="fa-name">Sacra Via</text>
      <path d={`M3 3H${W - 3}V${H - 3}H3Z`} class="fa-frame" /><path d={`M6.5 6.5H${W - 6.5}V${H - 6.5}H6.5Z`} class="fa-line" fill="none" />
    </>
  );
}
