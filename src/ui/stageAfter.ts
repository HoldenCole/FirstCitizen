// The last picture of a great scene (ui/stage.tsx, when the answer has been given and it is over): the field after a battle
// that was won, lost or broken off, a town that is open or has held, a court when the verdict has been cried, the temple at
// the end of a triumph. The same sheet, cast and line as ui/stageArt.ts; all that matters stands between x 380 and 1220.
import { DEFS, drawn, fill, line, n, series } from './titleScene';
import * as F from './stageFigures';
import { blaze, camp, country, posed, sign, type LookOf } from './stageBattle';
import { Cast, H, W } from './stageKit';
import type { StageView } from '../engine/stage';

const { g } = F;
/** an arm thrown up, with a sword in it or a spear */
const raised = (what: 'sword' | 'spear' | 'hand'): string => F.limb([[4, -73], [15, -84], [20, -101]], 5, 'skin')
  + (what === 'sword' ? drawn('M 17.6 -104 L 22 -131 L 25.6 -136 L 26 -130 L 22.4 -103 Z', 'marble', 1.1) + line('M 14.6 -104 L 25.4 -102', 2.6) : what === 'spear' ? line('M 4 -96 L 40 -112', 3.2) + line('M 4 -96 L 40 -112', 1.4, 1, 'roof') + drawn('M 39 -114 L 50 -117 L 41 -109.6 Z', 'marble', 0.9) : line('M 20 -102 l 1 -6 M 21 -102 l 5 -4', 2.6, 1, 'skin'));
/** a man of the line when he has won, with his shield on his arm still */
const cheering = (m: F.Look, i: number): string => F.warrior({ ...m, arm: 'none', stride: 0.5 }) + raised(i % 3 === 1 ? 'spear' : i % 3 === 2 ? 'hand' : 'sword');
/** ...and when he has not: his shield gone, his head bare, going home */
const beaten = (m: F.Look, i: number): string => F.warrior({ ...m, arm: 'none', helm: i % 2 ? 'hair' : m.helm, shield: 'none', stride: 0.7, ...(i === 2 ? { cloak: 'edge' } : {}) });
/** a weapon standing in the grass where it fell, a shield on the ground */
const litter = (look: F.Look, x: number, y: number, k: number, tilt: number): string => g(F.shield(!look.shield || look.shield === 'none' ? 'oval' : look.shield, look.paint ?? 'leaf', look.mark ?? 'glint', 0, 0), `translate(${n(x)} ${n(y)}) rotate(${tilt}) scale(${n(k * 0.9)} ${n(k * 0.5)})`);
const stuck = (x: number, y: number, k: number, lean: number): string => { const d = `M ${n(x)} ${n(y)} L ${n(x + lean * k)} ${n(y - 92 * k)}`; return line(d, 3.2) + line(d, 1.4, 1, 'roof'); };
/** his place in it: red cloak and crest if men are under him, a soldier's coat if not */
function himself(c: Cast, man: F.Look, chief: boolean, x: number, y: number, k: number, mood: 'up' | 'down' | 'still', flip = false): string {
  return c.mine(`after${mood}`, (own) => F.warrior({ ...man, ...(chief ? { cloak: 'red', helm: 'hair', coat: 'scale' } : mood === 'up' ? {} : { helm: 'hair' }), shield: chief || mood !== 'up' ? 'none' : man.shield, arm: 'none', stride: mood === 'down' ? 0.7 : 0.45, ...own }) + (mood === 'up' ? raised(chief ? 'hand' : 'sword') : ''), x, y, k, flip);
}
/** two men with a third between them on a shield or a cloak */
const carried = (c: Cast, m: F.Look, x: number, y: number, k: number, flip = false, who = g(F.fallen(m.tunic ?? 'toga2', 'none'), 'translate(0 -44) scale(.86)')): string => g(c.put('bearer', () => F.warrior({ ...m, helm: 'hair', shield: 'none', arm: 'none', stride: 0.6 }) + F.limb([[4, -72], [11, -60], [17, -47]], 5, 'skin'), -46, 0, 1)
  + drawn('M -34 -46 C -10 -38 22 -38 46 -46 L 44 -40 C 22 -32 -10 -32 -32 -40 Z', 'edge', 1.4) + who + c.put('bearer', () => '', 58, 0, 1), `translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})`);

/** ...and when it is he that is carried */
const hisBier = (c: Cast, m: F.Look): string => { const at: [number, number, number] = [800, 590, 2.1], o = carried(c, m, 800, 584, 1.62, true, '') + c.mine('borne', () => F.fallen('red', 'none') + drawn('M 31 -12.4 C 38 -12.6 38.4 -3 34 -0.6 C 34.6 -5 33.6 -8 28.4 -11 Z', 'hair', 1), 800, 513, 1.4, true, at); c.box(560, 360, 1180, 604); return o; };

/** The field after the fight. Undefined for the grounds that keep the sheets of the fight itself (a landing among the ships,
 *  a rampart that is held): there the lines run or stand by themselves (stageBattle.ts). */
export function afterBattle(v: StageView, key: string): string | undefined {
  const l0 = v.look, end = v.end; if (!end || end === 'done' || l0.ground === 'sea' || l0.ground === 'rampart') return undefined;
  const river = l0.ground === 'river', walls = l0.ground === 'walls';
  // the day has gone on: a clear one ends red
  const l: LookOf = { ...l0, ...(river ? { ground: 'plain' as const } : {}), ...((l0.sky ?? 'clear') === 'clear' && end !== 'won' ? { sky: 'dusk' as const } : {}) };
  const c = new Cast(key, v.me), r = series(l.ground.length * 71 + l.foe.length * 13 + (end === 'won' ? 1 : end === 'lost' ? 2 : 3));
  const hurt = l0.did === 'hurt', chief = !/^(|.*(miles|soldier|legionary|recruit).*)$/i.test(v.us[0]?.role ?? ''), men = F.romansOf(l.age, l.year), foes = F.foesOf(l.foe, l.age, l.year, l.folk), rides = l.foe === 'riders' || l.foe === 'mailed';
  const red = l.age === 'manipular' || l.year < 1;
  const ourDead = (x: number, y: number, k: number, flip = false) => c.put('fu', () => F.fallen(red ? 'stone' : 'red', l.age === 'late' ? 'oval' : l.year < 1 ? 'scutum' : 'tile'), x, y, k, flip);
  const hisDead = (x: number, y: number, k: number, flip = true) => c.put('ft', () => F.fallen(foes[0].tunic ?? 'edge', foes[0].shield, foes[0].paint), x, y, k, flip);
  let o = country(l, r, c); const white = l.sky === 'snow' || l.sky === 'sleet', night = l.sky === 'night';
  if (river) o += drawn('M 0 292 C 260 282 520 300 800 290 S 1320 280 1600 294 V 326 C 1300 318 1080 328 800 322 S 280 314 0 330 Z', 'water', 1.3) + line('M 60 306 q 26 -5 52 0 M 330 302 q 30 -5 60 0 M 640 312 q 26 -5 52 0 M 940 304 q 30 -5 60 0 M 1290 308 q 26 -5 52 0', 1, 0.6);
  // the ground from the middle of the field on is clear for them, whatever stood there
  const open = !walls && !river && !['lake', 'forest', 'pass'].includes(l.ground);
  const row = (id: string, draw: (i: number) => string, from: number, step: number, many: number, y: number, k: number, flip = false): string => { let d = ''; for (let i = 0; i < many; i++) d += c.put(`${id}${i % 3}`, () => draw(i % 3), from + i * step + (r() - 0.5) * step * 0.35, y + (r() - 0.5) * 12 * k, k, flip); return d; };
  const cheers = (from: number): string => row('ck', (i) => cheering(men[i], i), from, 34, 13, 398, 0.82) + row('ck', (i) => cheering(men[i], i), from - 20, 48, 9, 452, 1.08) + row('ck', (i) => cheering(men[i], i), from - 40, 66, 7, 524, 1.4);
  const signs = (x: number, y: number, k: number): string => c.put('eagle', F.eagle, x, y, k) + c.put('std', F.standard, x + 56 * k, y - 10, k * 0.96);
  const held = (id: string, art: () => string, x: number, y: number, k: number, lean: number, who: F.Look, flip = false): string => g(art(), `translate(${n(x + (flip ? -18 : 18) * k)} ${n(y - 26 * k)}) rotate(${lean}) scale(${k})`) + c.put(id, () => F.warrior({ ...who, shield: 'none', arm: 'none', stride: 0.4 }) + F.limb([[4, -72], [13, -68], [18, -74]], 5, 'skin'), x, y, k, flip);
  let p = '';
  if (end === 'won' && !walls) {
    if (open) o += camp(1130, l.ground === 'desert' ? 290 : 284, 0.8, l.foe === 'romans') + blaze(1200, 292, 0.8);
    // what is left of them, a long way off and going further
    for (let i = 0; i < 30; i++) { const q = i % 3, x = 860 + r() * 720, y = 344 + r() * 30, k = 0.46 + (y - 344) / 200; p += rides ? c.put(`rn${q}`, () => F.rider({ ...foes[q], arm: 'none', shield: 'none' }, ['edge', 'roof', 'shade'][q]), x, y, k * 0.9) : c.put(`rn${q}`, () => g(F.warrior({ ...posed(foes[q], 'run'), shield: 'none' }), 'rotate(8)'), x, y, k); }
    p += hisDead(700, 398, 0.78) + hisDead(1010, 402, 0.8, false) + hisDead(1290, 418, 0.9) + litter(foes[0], 900, 412, 1, 70) + litter(foes[1], 1160, 424, 1.1, -64) + stuck(1080, 430, 0.8, 16) + stuck(840, 420, 0.7, -14);
    p += cheers(60) + signs(452, 452, 1.1);
    // their standards, in the hands of your men, and those who threw down their arms
    if (!l.road) p += held('take1', () => sign(l), 930, 540, 1.36, -11, men[1]) + held('take2', () => sign(l), 1012, 566, 1.44, 12, men[0]);
    for (let i = 0; i < (l.road ? 2 : 4); i++) p += c.put(`cap${i % 3}`, () => F.captive(l.foe, i, false, l.folk), 1142 + i * 74, 560 + (i % 2) * 12, 1.36, true);
    p += c.put('guard', () => F.warrior({ ...men[0], arm: 'stand', stride: 0.4 }), 1448, 566, 1.44, true);
    p += litter(foes[0], 640, 586, 1.6, 62) + litter(foes[2 % foes.length], 706, 594, 1.5, -58) + hisDead(1120, 604, 1.3) + stuck(600, 590, 1.1, 18);
    c.box(620, 360, 1180, 600); p += himself(c, men[0], chief, 800, 594, 1.7, 'up');
  } else if (end === 'lost' && !walls) {
    if (open) o += camp(330, 288, 0.8, true) + blaze(400, 296, 0.9);
    p += row('ek', (i) => cheering(foes[i], i), 900, 36, 18, 392, 0.82, true) + row('ek', (i) => cheering(foes[i], i), 960, 50, 12, 446, 1.06, true);
    for (let i = 0; i < 24; i++) { const q = i % 3, x = 20 + r() * 560, y = 350 + r() * 34, k = 0.52 + (y - 350) / 190; p += c.put(`ur${q}`, () => g(F.warrior({ ...posed(men[q], 'run'), shield: 'none' }), 'rotate(8)'), x, y, k, true); }
    p += ourDead(700, 400, 0.8) + ourDead(560, 440, 0.95, true) + ourDead(860, 452, 1) + ourDead(960, 500, 1.15, true) + stuck(790, 440, 0.9, 16) + stuck(640, 418, 0.7, -12) + litter(men[0], 760, 470, 1.1, 66);
    p += row('ek', (i) => cheering(foes[i], i), 1130, 70, 8, 528, 1.4, true);
    // your eagle, in the wrong hands; and one on the ground
    p += held('took', () => (l.year >= -103 ? F.eagle() : F.standard()), 1050, 548, 1.44, -12, foes[0], true);
    p += g(F.standard(), 'translate(1000 590) rotate(-97) scale(1.35)') + ourDead(880, 594, 1.4);
    p += c.put('b0', () => beaten(men[0], 0), 330, 540, 1.36, true) + c.put('b1', () => beaten(men[1], 1), 410, 566, 1.46, true) + carried(c, men[0], 220, 584, 1.5, true) + c.put('b2', () => beaten(men[2], 2), 520, 552, 1.4, true);
    c.box(560, 360, 1100, 604); p += himself(c, men[0], chief, 660, 594, 1.68, 'down', true);
  } else if (!walls) {
    if (open) o += camp(1130, l.ground === 'desert' ? 290 : 284, 0.8, l.foe === 'romans') + camp(330, 288, 0.8, true);
    // two lines, each where it began, and between them what is left of the day
    p += row('tw', (i) => F.warrior(posed(foes[i], 'wait')), 1130, 26, 18, 374, 0.62, true) + row('uw', (i) => F.warrior(posed(men[i], 'wait')), 10, 27, 17, 376, 0.64);
    for (const [x, y, k, mine, f] of [[620, 392, 0.76, 1, 0], [760, 404, 0.8, 0, 1], [900, 396, 0.78, 1, 1], [1010, 420, 0.9, 0, 0], [700, 452, 1, 0, 1], [1110, 470, 1.05, 1, 0], [960, 500, 1.15, 0, 1], [540, 470, 1.05, 1, 1]] as const) p += mine ? ourDead(x, y, k, !!f) : hisDead(x, y, k, !!f);
    p += stuck(820, 430, 0.8, 15) + stuck(1040, 480, 0.95, -14) + stuck(600, 430, 0.8, 10) + litter(foes[0], 850, 470, 1.2, 66) + litter(men[0], 640, 500, 1.3, -60);
    p += (hurt ? '' : carried(c, men[0], 990, 578, 1.46, true)) + carried(c, men[0], 470, 560, 1.34, true);
    p += c.put('look', () => F.warrior({ ...men[1], helm: 'hair', shield: 'none', arm: 'none', stride: 0.4 }) + F.limb([[4, -72], [13, -64], [22, -58]], 5, 'skin') + line('M 22 -58 V -48', 1.6) + drawn('M 15 -48 H 29 L 27 -30 H 17 Z', 'lamp', 1.5) + fill('M 22 -33 c -4 -5 -1 -9 0 -12 c 3 5 5 8 0 12 Z', 'sun'), 1130, 560, 1.44, true) + ourDead(1210, 594, 1.3) + stuck(690, 590, 1.2, -16) + litter(men[0], 900, 592, 1.5, 62);
    c.box(560, 360, 1180, 604); p += c.put('std', F.standard, 712, 560, 1.4) + (hurt ? hisBier(c, men[0]) : himself(c, men[0], chief, 780, 594, 1.68, 'still'));
  } else if (end === 'won') {
    // the gate has gone in, your colours are on the wall, and the people of the town come out with their hands up
    p += blaze(1420, 200, 0.8) + blaze(940, 206, 0.5) + [772, 800, 1060, 1090, 880, 930].map((x, i) => c.put(`uw${i % 3}`, () => cheering(men[i % 3], i % 3), x, x > 850 && x < 1000 ? 216 : 150, 0.5)).join('') + c.put('banner', () => F.banner(), 758, 146, 0.7) + c.put('banner', () => F.banner(), 1052, 146, 0.7);
    p += hisDead(960, 372, 0.7) + hisDead(1300, 384, 0.76, false) + litter(foes[0], 1050, 392, 0.9, 64);
    for (let i = 0; i < 9; i++) p += c.put(`tp${i % 3}`, () => (i % 3 === 1 ? F.citizen({ cloth: 'edge', arm: 'up', beard: true, head: 'bald' }) : F.woman({ cloth: i % 3 ? 'edge' : 'toga2', arm: 'up', head: i % 3 ? 'long' : 'veil' })), 1172 + (i % 2 ? 1 : -1) * i * 9, 340 + i * 15, 0.6 + i * 0.06, true);
    p += cheers(40) + signs(440, 452, 1.1) + c.put('std2', F.banner, 590, 440, 1.05);
    for (let i = 0; i < 3; i++) p += c.put(`cap${i % 3}`, () => F.captive(l.foe, i, i === 0, l.folk), 960 + i * 74, 556 + (i % 2) * 12, 1.4, true);
    p += c.put('guard', () => F.warrior({ ...men[0], arm: 'stand', stride: 0.4 }), 1262, 572, 1.46, true) + litter(foes[0], 660, 598, 1.6, 62) + hisDead(1090, 606, 1.3);
    c.box(640, 130, 1200, 600); p += himself(c, men[0], chief, 800, 594, 1.7, 'up');
  } else {
    const ladder = (x: number, y: number, dx: number, dy: number, many = 9): string => { let d = `M ${x} ${y} L ${x + dx} ${y + dy} M ${x + 10} ${y + 12} L ${x + dx + 10} ${y + dy + 12} `; for (let i = 1; i < many; i++) d += `M ${n(x + dx * (i / many))} ${n(y + dy * (i / many))} l 10 12 `; return line(d, 3.8) + line(d, 1.8, 1, 'roof'); };
    p += ladder(840, 372, 118, -14) + ladder(1010, 392, 60, 10, 5) + ladder(1210, 380, 126, 12);
    if (end === 'lost') {
      p += [760, 850, 930, 1020, 1060, 1230, 1330, 1420].map((x, i) => ourDead(x, 356 + (i * 13) % 40, 0.66 + (i % 3) * 0.06, i % 2 === 0)).join('') + stuck(900, 392, 0.7, 14) + stuck(1140, 402, 0.75, -12) + drawn('M 958 414 h 74 l 14 -34 h -74 Z', 'roof', 1.5) + line('M 972 380 l 22 34 M 1000 380 l 22 34', 1.2) + line('M 952 420 l 40 -6 M 1020 420 l 44 6', 5) + blaze(1010, 398, 0.42);
      for (let i = 0; i < 20; i++) p += c.put(`bk${i % 3}`, () => beaten(men[i % 3], i % 3), 70 + i * 34 + r() * 14, 424 + (i % 4) * 16, 0.86 + (i % 4) * 0.08, true);
      p += carried(c, men[0], 960, 560, 1.4, true) + carried(c, men[0], 380, 578, 1.5, true) + c.put('b1', () => beaten(men[1], 1), 560, 566, 1.46, true) + ourDead(1130, 590, 1.3) + g(F.standard(), 'translate(1240 596) rotate(-97) scale(1.3)');
      c.box(620, 140, 1120, 604); p += himself(c, men[0], chief, 740, 594, 1.68, 'down', true);
    } else {
      p += ourDead(930, 380, 0.7) + ourDead(1120, 392, 0.74, true);
      p += row('uw', (i) => F.warrior(posed(men[i], 'wait')), 20, 36, 16, 420, 0.9) + row('uw', (i) => F.warrior(posed(men[i], 'wait')), 0, 52, 11, 476, 1.16) + carried(c, men[0], 990, 560, 1.4, true) + c.put('std', F.standard, 730, 560, 1.4);
      c.box(640, 140, 1120, 604); p += (hurt ? hisBier(c, men[0]) : himself(c, men[0], chief, 800, 594, 1.68, 'still'));
    }
  }
  const sky = ` st-sky-${l0.sky ?? 'clear'}${night ? ' st-dark' : ''}`;
  let snow = ''; if (white) { const q = series(5); for (let i = 0; i < 170; i++) snow += `M ${n(q() * W)} ${n(q() * H)} h .1 `; }
  return `<div class="st-field st-on-${l0.ground} st-after"><svg class="st-plate st-land${sky}" data-box="${c.subject().join(' ')}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${DEFS}${c.defs()}${g(o + p)}${snow ? line(snow, 4.6, 0.95, 'snow') : ''}</svg></div>`;
}
