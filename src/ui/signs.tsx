// Small signs cut in one colour, for lists, maps and the triumph: never an emoji, whose look changes with the machine.
// Each is drawn on a 24-unit square in the colour of the text around it: `s` is cut as a line, `f` is filled.
interface Cut { s?: string; f?: string }

const wheel = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** a leaf (or an ear of corn) lying along a line at an angle, its foot at x, y */
function leaf(x: number, y: number, deg: number, len = 5.4, wid = 1.7): string {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
  const p = (u: number, v: number): string => `${(x + u * c - v * n).toFixed(1)} ${(y + u * n + v * c).toFixed(1)}`;
  return `M${p(0, 0)}Q${p(len / 2, -wid * 2)} ${p(len, 0)}Q${p(len / 2, wid * 2)} ${p(0, 0)}Z`;
}
const ear = (x: number, top: number): string => [0, 1, 2].map((i) => leaf(x, top + 5 + i * 4, -50, 4.8, 1.3) + leaf(x, top + 5 + i * 4, -130, 4.8, 1.3)).join('') + leaf(x, top + 4, -90, 5, 1.3);
const grapes = [[8, 10], [12, 10], [16, 10], [10, 13.6], [14, 13.6], [12, 17.2]].map(([x, y]) => wheel(x, y, 2)).join('');
const TEMPLE: Cut = { f: 'M2.5 9L12 3.5L21.5 9Z', s: 'M3 20.5H21M4.5 18H19.5M6 10.5V18M10 10.5V18M14 10.5V18M18 10.5V18' };
const WHEAT: Cut = { f: ear(12, 1), s: 'M12 8V22' };

const SIGNS = {
  domus: { s: 'M2.5 11.5L12 4L21.5 11.5M5 10V20.5H19V10M10 20.5V14H14V20.5' },
  insula: { s: 'M5 21V3.5H19V21M3 21H21M8 7.5H10M14 7.5H16M8 11.5H10M14 11.5H16M8 15.5H10M14 15.5H16' },
  bakery: { s: `${wheel(12, 12, 8.5)}M12 3.5V20.5M3.5 12H20.5M6 6L18 18M18 6L6 18` },
  workshop: { f: 'M10 7C5.5 9.5 6.5 16 12 22C17.5 16 18.5 9.5 14 7V3.5H10Z', s: 'M9 3H15M9.6 4.5C6 4.5 5.6 8 7 10M14.4 4.5C18 4.5 18.4 8 17 10' },
  horrea: { s: 'M2.5 9L12 4L21.5 9M4 9V20.5H20V9M7 20.5V15A2 2 0 0 1 11 15V20.5M13 20.5V15A2 2 0 0 1 17 15V20.5' },
  baths: { s: 'M3 20.5H21M5 20.5V15A7 7 0 0 1 19 15V20.5M10 20.5V17A2 2 0 0 1 14 17V20.5M9 6.5C7.8 5 10 4 9 2.5M15 6.5C13.8 5 16 4 15 2.5' },
  farm: WHEAT,
  olive: { s: 'M4 21C9 17 14 11 20 3.5', f: leaf(8, 17.6, -100) + leaf(12, 13.4, -95) + leaf(16, 8.8, -100, 5) + leaf(9, 17, 5) + leaf(17, 7.4, 20, 5) + wheel(15, 15, 2.1) },
  vineyard: { f: grapes, s: 'M12 8C12 5.5 13 4 15 3M12 7C9 7 7.5 5.5 7.5 3.5C10 3.5 12 4.8 12 7' },
  villa: { s: 'M2 13H22M4 13V20.5H20V13M8 13L12 9.5L16 13M8.5 20.5V16M12 20.5V16M15.5 20.5V16', f: 'M2 13L5 10H19L22 13Z' },
  temple: TEMPLE,
  ship: { f: 'M2.5 15H20.5C20.5 18.5 18 20.5 15 20.5H8C5 20.5 3 18.5 2.5 15ZM6.5 5.5H17.5C16.5 7.5 16.5 10 17.5 12H6.5C7.5 10 7.5 7.5 6.5 5.5Z', s: 'M12 15V3' },
  brickworks: { s: 'M3 6H21V18H3ZM3 10H21M3 14H21M9 6V10M15 6V10M6 10V14M12 10V14M18 10V14M9 14V18M15 14V18' },
  ludus: { s: 'M5 9A7 6 0 0 1 19 9V20L14 21V14M5 9V20L10 21V14M3 10H21', f: 'M10 14H14V11H10ZM11 3C12.5 1 17.5 2 19 6C16 4.4 14 4 11 4.6Z' },
  latifundium: { f: ear(7.5, 1) + ear(16.5, 1), s: 'M7.5 8L10.5 22M16.5 8L13.5 22M8 16.5H16' },
  mine: { s: 'M5.5 21L15 7.5', f: 'M6 4.5C12.5 2.6 19 6.4 21 13.5C17.6 9.4 12.4 6.6 6 4.5Z' },
  swords: { s: 'M4.5 3.5L17.5 16.5M19.5 3.5L6.5 16.5M14.5 19L20 13.5M9.5 19L4 13.5M17.8 16.8L21 20M6.2 16.8L3 20' },
  eagle: { f: 'M12 4.5C13 4.5 13.7 5.4 13.7 6.5L16.5 6C18.8 5.4 20.6 4.2 22 2.5C22.2 8 20 12.4 15.8 14.2L14.2 15L15.5 19.5L12 21.5L8.5 19.5L9.8 15L8.2 14.2C4 12.4 1.8 8 2 2.5C3.4 4.2 5.2 5.4 7.5 6L10.3 6.5C10.3 5.4 11 4.5 12 4.5Z' },
  bow: { s: 'M6 2.5C17.5 5.5 18.5 18 8.5 21.5M6 2.5L8.5 21.5M3 14L20.5 8.6M20.5 8.6L16.6 7.6M20.5 8.6L18 11.8' },
  snow: { s: 'M12 2.5V21.5M3.8 7.2L20.2 16.8M20.2 7.2L3.8 16.8M9.5 4L12 6.5L14.5 4M9.5 20L12 17.5L14.5 20' },
  trumpet: { f: 'M2.5 17.5L16.5 8.5L21.5 4V15L17.5 11L3.5 19.5Z' },
  cart: { f: 'M3 7H21L18.5 14H5.5Z', s: `${wheel(8, 18, 2.8)}${wheel(16, 18, 2.8)}` },
  picture: { s: 'M3.5 4.5H20.5V19.5H3.5Z', f: 'M6 17L10.5 9.5L13.5 14L15.5 11.5L18.5 17Z' },
  bull: { s: 'M2.5 4C3 8.5 6 9.5 8.5 9.5M21.5 4C21 8.5 18 9.5 15.5 9.5', f: 'M8 8.5H16L18.5 11L15.8 12.5C15.8 16 14.5 21 12 21C9.5 21 8.2 16 8.2 12.5L5.5 11Z' },
  chains: { s: 'M2.5 12A3.5 2.6 0 1 1 9.5 12A3.5 2.6 0 1 1 2.5 12ZM14.5 12A3.5 2.6 0 1 1 21.5 12A3.5 2.6 0 1 1 14.5 12ZM8 12H16' },
  fasces: { s: 'M7.5 3V21.5M10.5 3V21.5M13.5 3V21.5M6 8H15M6 16.5H15', f: 'M14 3.5C19 2 21.5 7.5 19.5 11.5L14 9Z' },
  wreath: { s: 'M10.5 20.5C4.5 18 3.5 10 7.5 4M13.5 20.5C19.5 18 20.5 10 16.5 4', f: leaf(5.2, 13, -150, 4) + leaf(5.4, 9.6, -20, 4) + leaf(6.6, 17, -30, 4) + leaf(18.8, 13, -30, 4) + leaf(18.6, 9.6, -160, 4) + leaf(17.4, 17, -150, 4) + leaf(7.2, 5, -80, 3.6) + leaf(16.8, 5, -100, 3.6) },
  shield: { s: 'M6 2.5H18V21.5H6ZM6 2.5L18 21.5M18 2.5L6 21.5', f: wheel(12, 12, 3) },
  cross: { s: 'M5 5L19 19M19 5L5 19' },
} satisfies Record<string, Cut>;
export type SignName = keyof typeof SIGNS;
export const SIGN_NAMES = Object.keys(SIGNS) as SignName[];

/** A sign in the colour of its text. With `at` it sits inside another drawing, centred on that point. */
export function Sign({ name, size = 16, at, label }: { name: SignName; size?: number; at?: [number, number]; label?: string }) {
  const c: Cut = SIGNS[name];
  const place = at ? { x: at[0] - size / 2, y: at[1] - size / 2 } : { class: 'sign' };
  return (
    <svg {...place} width={size} height={size} viewBox="0 0 24 24" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      {c.f && <path d={c.f} fill="currentColor" />}
      {c.s && <path d={c.s} fill="none" stroke="currentColor" stroke-width={1.7} stroke-linecap="round" stroke-linejoin="round" />}
    </svg>
  );
}

/** The sign of each kind of property (data/world.ts PROPERTY_TYPES); a new kind with none of its own shows a house. */
export const propertySign = (type: string): SignName => (type in SIGNS ? type as SignName : 'domus');
