// Conquest: its honours struck as coins (R762): the same three metals and the same rim as the faces of a life (coinSvg.ts), with a
// device of its own for each, taken from what Rome put on its coins: the prow, the trophy, the cap between two daggers, the shut doors
// of Janus. Gold for a war, silver for a great battle, bronze for the road and the commander. Not won yet: the bare metal is dull.
// The pictures for Steam are made from these (docs/CONQUEST_HONOURS.md).
import { honourOf, type Shelf } from '../engine/conquest/praemia';

type P = { lo: string; mid: string; hi: string; ink: string };
const METAL: Record<Shelf, P> = { war: { lo: '#8a6512', mid: '#c9a032', hi: '#f6dc86', ink: '#4d360a' }, world: { lo: '#8a6512', mid: '#c9a032', hi: '#f6dc86', ink: '#4d360a' }, day: { lo: '#6b7076', mid: '#aeb3b8', hi: '#f0f2f4', ink: '#3b3f44' }, road: { lo: '#5f3a17', mid: '#a5703a', hi: '#dcab6c', ink: '#3a220a' }, man: { lo: '#5f3a17', mid: '#a5703a', hi: '#dcab6c', ink: '#3a220a' } };
const DULL: P = { lo: '#77736a', mid: '#97938a', hi: '#b9b5ab', ink: '#5c5950' };

/** F is raised metal with an edge, L a cut line, K a hollow. */
const F = (d: string, t = ''): string => `<path d="${d}" class="f"${t && ` transform="${t}"`}/>`, L = (d: string, t = ''): string => `<path d="${d}" class="l"${t && ` transform="${t}"`}/>`, K = (d: string): string => `<path d="${d}" class="k"/>`;
const O = (x: number, y: number, r: number, c = 'f'): string => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`, G = (s: string, t: string): string => `<g transform="${t}">${s}</g>`, flip = (s: string): string => s + G(s, 'translate(100 0) scale(-1 1)');
const GROUND = L('M22 76H78');

const sword = F('M48 20L50 13L52 20L52.6 56H47.4Z') + L('M50 20V54') + F('M41 56H59V60H41Z') + F('M47.6 60H52.4V71H47.6Z') + L('M47.6 64H52.4M47.6 67.4H52.4') + O(50, 74.4, 3.8);
const dagger = F('M47.4 22L50 14L52.6 22L52 50H48Z') + L('M50 20V48') + F('M42 50C46 48 54 48 58 50V54H42Z') + F('M47.8 54H52.2V66H47.8Z') + F('M43.6 66H56.4V70H43.6Z');
const leaf = (x: number, y: number, a: number, k = 1): string => F('M0 0C5 -5 5.4 -11 0 -17C-5.4 -11 -5 -5 0 0Z', `translate(${x} ${y}) rotate(${a}) scale(${k})`);
const helmet = F('M31 58C28 36 38 25 52 25C66 25 73 37 71 52L69 58Z') + F('M29 57H73L79 63H26Z') + F('M38 63C37 72 42 80 52 82C56 78 54 70 52 63Z') + L('M34 50C44 45 60 45 70 49') + F('M47 25C46 19 55 19 54 25Z');
const plume = F('M50 21C38 6 20 14 20 40C24 34 28 31 32 31C36 24 42 21 50 21Z') + L('M46 18C36 13 26 20 23 34M42 20C35 19 29 25 26 32');
const scutum = (x: number, t = ''): string => G(F('M-11 -22Q0 -26 11 -22V22Q0 26 -11 22Z') + O(0, 0, 4.4) + L('M0 -22V-6M0 6V22M-9 -18L-3 -5M9 -18L3 -5M-9 18L-3 5M9 18L3 5'), `translate(${x} 48) ${t}`);
const eagle = flip(F('M50 38C42 30 34 32 28 20C24 34 28 46 40 52L50 56Z') + L('M31 28C33 37 38 43 46 47M30 35C33 43 38 48 45 51')) + F('M44 40C43 54 46 62 50 68C54 62 57 54 56 40Z') + F('M43 66L50 60L57 66L54 76H46Z') + L('M50 64V75') + F('M45 40C43 30 49 25 55 27C58 28 60 31 62 33L56 34C57 37 56 39 55 41Z') + O(53, 31, 0.9, 'd');
const tower = (x: number, y: number, k: number): string => G(F('M-11 0V-30H11V0Z') + F('M-14 -30V-39H-8.6V-35H-2.8V-39H2.8V-35H8.6V-39H14V-30Z') + K('M-4 0V-11A4 4 0 0 1 4 -11V0Z') + L('M-11 -20H-4M4 -20H11M-7 -14H-11M7 -14H11'), `translate(${x} ${y}) scale(${k})`);
const torch = F('M-3.4 0L-1.6 34H1.6L3.4 0Z') + F('M-6 -3H6V2H-6Z') + F('M0 -4C-9 -9 -5 -18 0 -27C1 -21 8 -16 5 -9C4 -6 2 -5 0 -4Z') + L('M0 -7C-3 -11 0 -14 1 -18');
const fir = (x: number, y: number, k: number): string => G(F('M-2 0V-7H2V0Z') + F('M0 -46L8 -30H4.6L13 -18H8L17 -6H-17L-8 -18H-13L-4.6 -30H-8Z') + L('M0 -40V-9'), `translate(${x} ${y}) scale(${k})`);
const men = (n: number, x: number, y: number, dx: number): string => Array.from({ length: n }, (_, i) => F('M-3 -4H3V5H-3Z', `translate(${x + i * dx} ${y})`)).join('');

const DEVICE: Record<string, string> = {
  cq_first: helmet + plume,
  // the trophy: a trunk with a helmet, a cuirass and two shields
  cq_war: F('M48 34H52V80H48Z') + scutum(29, 'scale(.8) rotate(-14)') + scutum(71, 'scale(.8) rotate(14)') + F('M38 38C42 41 58 41 62 38L64 46L59 48L60 64C54 67 46 67 40 64L41 48L36 46Z') + L('M50 42V64M43 52C46 55 49 54 50 52C51 54 54 55 57 52') + F('M43 32C42 22 46 18 50 18C54 18 58 22 57 32Z') + F('M41 31H59V34.4H41Z') + F('M50 18C46 14 47 10 50 10C53 10 54 14 50 18Z') + L('M36 80H64'),
  cq_both: scutum(33) + O(67, 48, 18) + O(67, 48, 12.5, 'l') + O(67, 48, 4.4) + F('M48.8 18H51.2V80H48.8Z') + F('M50 8L54 18L50 21L46 18Z'),
  // the winged thunderbolt
  cq_swift: flip(F('M46 46C36 40 28 40 16 30C16 42 24 52 46 54Z') + L('M20 36C28 43 36 46 46 48M22 41C30 47 38 50 46 51')) + F('M50 12C56 20 56 28 53 36H47C44 28 44 20 50 12Z') + F('M50 88C56 80 56 72 53 64H47C44 72 44 80 50 88Z') + F('M45 36H55L53 50L55 64H45L47 50Z') + L('M47 43H53M47 57H53M50 18V34M50 82V66') + L('M41 30L36 16L41 18M59 30L64 16L59 18M41 70L36 84L41 82M59 70L64 84L59 82'),
  // the crown of oak: for lives that were saved
  cq_sparing: [20, 48, 76, 104, 132].map((a) => flip(F('M0 0C4 -2 7 -3 6 -6C9 -8 7 -11 5 -11C7 -14 4 -17 0 -19C-4 -17 -7 -14 -5 -11C-7 -11 -9 -8 -6 -6C-7 -3 -4 -2 0 0Z', `translate(${(50 - Math.sin(a * Math.PI / 180) * 27).toFixed(1)} ${(49 + Math.cos(a * Math.PI / 180) * 27).toFixed(1)}) rotate(${(-92 + a).toFixed(0)}) scale(1.12)`))).join('') + flip(F('M39 71C36 71 35 75 38 78C41 79 43 76 42 73Z')) + F('M44 76C46 73 54 73 56 76L53 80L56 86H52L50 81L48 86H44L47 80Z') + `<text x="50" y="48" class="t" font-size="13">OB</text><text x="50" y="59" class="t" font-size="9">CIVES</text>`,
  cq_weaker: F('M48.6 22H51.4V74H48.6Z') + F('M38 74H62V78H38Z') + O(50, 20, 3.6) + F('M18 37L82 25L82.6 28L18.6 40Z') + L('M20 39L13 60M20 39L29 60M80 28L73 45M80 28L88 45') + F('M10 60H32C31 68 26 70 21 70C16 70 11 68 10 60Z') + F('M69 45H91C90 53 86 55 80 55C74 55 70 53 69 45Z') + O(21, 55.6, 4) + F('M73 45V36H79V45ZM81 45V33H87V45Z'),
  cq_hard: sword + flip(leaf(38, 76, -58) + leaf(31, 66, -40) + leaf(27, 53, -22)),
  cq_republic: F('M18 40C26 44 34 45 44 44H78L76 52L84 58L70 60L62 68H30C22 64 18 54 18 40Z') + F('M66 44V33H77V44Z') + F('M18 40C14 30 22 24 27 28C23 30 24 36 28 42Z') + L('M24 52H72M28 58H66') + O(56, 48.6, 2.2, 'd') + L('M34 58L28 76M43 58L38 76M52 58L48 76') + L('M18 76Q24 72 30 76T42 76T54 76T66 76T78 76') + L('M66 38H77M71.4 33V44'),
  cq_civil: G(dagger, 'translate(-24 6)') + G(dagger, 'translate(24 6)') + F('M37 54C36 38 44 28 50 28C56 28 64 38 63 54C56 58 44 58 37 54Z') + F('M35 54C44 59 56 59 65 54V58C56 63 44 63 35 58Z') + O(50, 26, 2.4) + `<text x="50" y="72" class="t" font-size="6.6">EID·MAR</text>`,
  cq_emperors: G(eagle, 'translate(50 46) scale(1.22) translate(-50 -48)') + flip(leaf(46, 86, -88, 0.9) + leaf(33, 82, -66, 0.9)),
  cq_all_wars: F('M47.4 78C49 64 48.6 54 48 44H52.6C52 56 53 66 53.6 78Z') + L('M48.6 52H52.4M48.8 59H52.6M48.6 66H53M48 72H53.4') + flip(F('M50 44C44 30 32 26 20 36C32 34 40 38 50 44Z') + F('M50 44C40 38 26 42 21 56C31 47 40 45 50 44Z') + F('M50 44C48 30 42 20 32 17C38 26 42 34 50 44Z')) + F('M50 44C46 34 46 24 50 13C54 24 54 34 50 44Z') + O(45, 48, 3.2) + O(55, 48, 3.2) + GROUND,
  // the doors of Janus, shut: peace by land and sea
  cq_all_sides: F('M20 36L50 18L80 36V41H20Z') + F('M23 41H77V76H23Z') + F('M18 76H82V81H18Z') + F('M40 48A10 10 0 0 1 60 48V76H40Z') + L('M50 38V76M40 56H60M40 66H60') + O(47, 61, 1.3, 'd') + O(53, 61, 1.3, 'd') + F('M27 45H32V76H27ZM68 45H73V76H68Z') + L('M34 41V76M66 41V76') + O(50, 30.6, 3.4),
  // the globe of the heavens, that stood under the foot of whoever had the world
  cq_world: O(50, 46, 26) + L('M27 34C40 44 62 58 74 56M73 34C60 44 38 58 26 56M50 20V72M24.6 46H75.4') + O(38, 34, 1.5, 'd') + O(62, 32, 1.5, 'd') + O(57, 63, 1.5, 'd') + O(41, 62, 1.5, 'd') + flip(leaf(47, 85, -74) + leaf(34, 81, -58) + leaf(24, 72, -40)),
  // three spheres on one stand
  cq_ages: O(50, 28, 14) + O(32, 55, 14) + O(68, 55, 14) + L('M37 24C44 32 56 32 63 24M50 14V42M19 51C26 59 38 59 45 51M32 41V69M55 51C62 59 74 59 81 51M68 41V69') + F('M24 72H76L72 82H28Z') + L('M28 77H72'),
  // the moon and the star of the kings of the East
  cq_stranger: F('M26 34C22 62 38 80 56 78C72 76 82 62 80 44C74 58 64 66 52 64C38 62 30 50 26 34Z') + L('M31 48C36 66 52 76 70 65') + F('M52 14L55.6 25.6L67 22L59.6 31.4L68 40L56 38.6L52 50L48 38.6L36 40L44.4 31.4L37 22L48.4 25.6Z') + O(52, 32, 3.2) + [0, 1, 2].map((i) => O(20 + i * 5, 74 + i * 6, 1.8)).join(''),
  cq_day: F('M48.6 16H51.4V84H48.6Z') + F('M50 6L54 15H46Z') + F('M29 22H71V26H29Z') + F('M31 26H69V56C62 60 56 53 50 57C44 53 38 60 31 56Z') + L('M31 32H69') + `<text x="50" y="47.6" class="t" font-size="11.5">VIC</text>` + flip(leaf(47, 82, -66) + leaf(40, 73, -40)),
  cq_three: L('M50 48V11M50 48L15 70M50 48L85 70') + G(sword, 'translate(30 35) rotate(30) scale(.66) translate(-50 -46)') + tower(69, 51, 0.82) + G(F('M-1.8 -14H1.8V14H-1.8Z') + F('M-14 4C-10 15 -5 18 0 20C5 18 10 15 14 4L8.6 7C7 12 4 14 0 14.6C-4 14 -7 12 -8.6 7Z') + O(0, -17, 3.6) + F('M-7 -11H7V-8H-7Z'), 'translate(50 74) scale(.98)'),
  cq_better: F('M46 84C52 60 58 36 70 14L72.6 15.4C62 38 56 62 50 85Z') + [0, 1, 2, 3, 4, 5].map((i) => leaf(52 + i * 3.4, 66 - i * 8.6, -34, 1.05) + leaf(54.6 + i * 3.4, 66 - i * 8.6, 74, 0.95)).join('') + F('M20 74C28 78 40 79 50 76L48 82C38 85 28 84 19 80Z'),
  // Fortune's wheel, and her rudder
  cq_turned: O(44, 48, 27) + O(44, 48, 20.4, 'k') + [0, 45, 90, 135].map((a) => F('M-1.7 -21H1.7V21H-1.7Z', `translate(44 48) rotate(${a})`)).join('') + O(44, 48, 5.4) + F('M72 18H76V56H72Z', 'rotate(8 74 40)') + F('M68 54H75C80 62 78 74 70 82C64 74 64 62 68 54Z') + L('M71 57V77') + F('M68 16H80V20H68Z', 'rotate(8 74 18)'),
  // the crescent that closed at Cannae, and the block that broke it
  cq_cannae: [-66, -44, -22, 0, 22, 44, 66].map((a) => `<ellipse cx="${(50 + Math.sin(a * Math.PI / 180) * 33).toFixed(1)}" cy="${(52 - Math.cos(a * Math.PI / 180) * 33).toFixed(1)}" rx="5.4" ry="6.4" class="f"/>`).join('') + men(4, 38.6, 69, 7.6) + men(4, 38.6, 58, 7.6) + men(2, 46.2, 47, 7.6) + F('M50 24L55 36H45Z') + L('M50 36V41'),
  cq_varus: fir(26, 78, 0.92) + fir(74, 78, 0.92) + F('M48.8 42H51.2V80H48.8Z') + F('M42 38H58V43H42Z') + G(eagle, 'translate(23 1) scale(.54)') + O(50, 52, 4.6) + O(50, 62, 4.6) + GROUND,
  cq_all_days: F('M28 28H70V72H28Z') + L('M35 38H63M35 45H63M35 52H63M35 59H55') + F('M22 22H76C81 22 81 32 76 32H22C17 32 17 22 22 22Z') + F('M22 68H76C81 68 81 78 76 78H22C17 78 17 68 22 68Z') + O(76, 27, 2.6, 'l') + O(76, 73, 2.6, 'l') + F('M15 24.6H19V29.4H15ZM15 70.6H19V75.4H15Z'),
  cq_road: F('M36 74V30A14 14 0 0 1 64 30V74Z') + F('M31 74H69V80H31Z') + `<text x="50" y="40" class="t" font-size="10">MP</text><text x="50" y="56" class="t" font-size="13">III</text>` + L('M40 62H60') + L('M18 80H31M69 80H82'),
  cq_long_road: F('M43 40H57L78 82H22Z') + L('M50 44V50M50 55V63M50 69V80') + F('M34 40V22H42V40ZM58 40V22H66V40Z') + F('M31 16H69V22H31Z') + F('M42 22H58V40H56V32A6 6 0 0 0 44 32V40H42Z') + F('M20 66V56A3 3 0 0 1 26 56V66ZM76 66V56A3 3 0 0 1 82 56V66Z') + L('M20 40H34M66 40H80'),
  cq_school: F('M14 48C26 30 62 26 84 44C70 66 32 68 14 48Z') + O(50, 47, 13) + O(50, 47, 6, 'd') + O(53.4, 43.4, 1.9) + L('M16 38C30 22 62 18 84 34') + L('M34 63C32 74 24 77 20 71M56 64C58 74 66 79 74 74'),
  // the centurion's crest runs from ear to ear
  cq_veteran: F('M22 38C24 16 40 11 50 11C60 11 76 16 78 38L68 42C66 32 60 27 50 27C40 27 34 32 32 42Z') + L('M28 38C30 26 38 19 40 15M36 32C38 24 42 18 45 13M44 28V13M56 28V13M64 32C62 24 58 18 55 13M72 38C70 26 62 19 60 15') + F('M32 56C30 38 38 27 50 27C62 27 70 38 68 56Z') + F('M28 54C40 48 60 48 72 54V60C60 55 40 55 28 60Z') + F('M33 60C32 72 35 80 43 82C46 76 45 68 44 59Z') + F('M67 60C68 72 65 80 57 82C54 76 55 68 56 59Z') + L('M50 29V48'),
  cq_duel: G(sword, 'rotate(38 50 50)') + G(sword, 'rotate(-38 50 50)') + O(50, 46, 0.1, 'l'),
  cq_gates: F('M18 36V28H25V32H31V28H38V32H44V28H56V32H62V28H69V32H75V28H82V36V80H18Z') + K('M34 80V56A16 16 0 0 1 66 56V80Z') + F('M34 80V52L23 56V84ZM66 80V52L77 56V84Z') + L('M34 62L23 66M34 72L23 76M66 62L77 66M66 72L77 76') + F('M42 80L48 62H52L58 80Z'),
  // one torch is lit at the other
  cq_heir: G(torch, 'translate(35 47) rotate(-14) scale(1.02)') + G(torch, 'translate(67 57) rotate(16) scale(.78)') + L('M42 24C48 18 56 20 60 27'),
  cq_father: F('M36 40C30 54 36 66 44 70V76H56V70C64 66 70 54 64 40Z') + F('M34 34H66V40H34Z') + F('M40 34C40 26 60 26 60 34Z') + O(50, 25, 2.8) + F('M38 76H62V81H38Z') + L('M36 47H64M37 60H63') + L('M40 53.6L43 50.4L46 53.6L49 50.4L52 53.6L55 50.4L58 53.6L61 50.4') + L('M34 42C26 42 26 52 34 54M66 42C74 42 74 52 66 54') + F('M80 82L78 30L80 20L83.4 30L82.4 82Z') + flip(leaf(34, 82, -76, 0.8)),
};
export const deviceOf = (id: string): string | undefined => DEVICE[id];
const BEADS = Array.from({ length: 48 }, (_, i) => { const a = (i * Math.PI) / 24; return `<circle cx="${(50 + Math.cos(a) * 46.4).toFixed(1)}" cy="${(50 + Math.sin(a) * 46.4).toFixed(1)}" r=".95"/>`; }).join('');
/** One coin. `lit` strikes it in relief: for the large ones and for Steam, not for a list of them. */
export function nummus(id: string, on = true, lit = false): string {
  const h = honourOf(id); if (!h || !DEVICE[id]) return ''; const c = on ? METAL[h.on] : DULL, u = `nm-${id}-${on ? 1 : 0}${lit ? 'l' : ''}`;
  const grad = (n: string, a: string, b: string, d: string) => `<radialGradient id="${u}-${n}" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>`;
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${grad('disc', c.hi, c.mid, c.lo)}${grad('field', c.mid, c.mid, c.lo)}<linearGradient id="${u}-face" x1=".15" y1=".05" x2=".9" y2="1"><stop offset="0" stop-color="${c.hi}"/><stop offset=".62" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.lo}"/></linearGradient>${lit ? `<filter id="${u}-relief" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation=".9" result="b"/><feSpecularLighting in="b" surfaceScale="2.2" specularConstant=".7" specularExponent="16" lighting-color="${c.hi}" result="sp"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="lit"/><feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="0" k2="1" k3=".55" k4="0"/></filter>` : ''}</defs>`
    + `<circle cx="50" cy="50" r="49.4" fill="url(#${u}-disc)"/><circle cx="50" cy="50" r="43.6" fill="url(#${u}-field)" stroke="${c.lo}" stroke-width=".9"/><g fill="${c.lo}">${BEADS}</g>`
    + `<g transform="translate(50 50) scale(.9) translate(-50 -49)"${lit ? ` filter="url(#${u}-relief)"` : ''}>${DEVICE[id].replace(/class="f"/g, `fill="url(#${u}-face)" stroke="${c.ink}" stroke-width="1.5" stroke-linejoin="round"`).replace(/class="l"/g, `fill="none" stroke="${c.ink}" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"`).replace(/class="k"/g, `fill="${c.lo}" stroke="${c.ink}" stroke-width="1.5"`).replace(/class="d"/g, `fill="${c.ink}"`).replace(/class="t"/g, `fill="${c.ink}" text-anchor="middle" font-family="Cinzel, 'Trajan Pro', Georgia, serif" font-weight="600"`)}</g></svg>`;
}
