import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const F = '../../../node_modules/@fontsource/', b64 = (p) => readFileSync(F + p).toString('base64');
const css = `@font-face{font-family:Mar;src:url(data:font/woff2;base64,${b64('marcellus/files/marcellus-latin-400-normal.woff2')})}@font-face{font-family:Spe;src:url(data:font/woff2;base64,${b64('spectral/files/spectral-latin-600-normal.woff2')})}*{margin:0}`;
export const INK = '#1b1815', RED = '#b23a28', CREAM = '#efe4cd', GOLD = '#c9983f';
// the goose, standing, calling: feet on y=360, facing right
export const goose = (ink, line, eye = line) => `<g>
<path fill="${ink}" d="M22 226 C48 234 74 228 102 218 C138 206 176 206 204 212 C232 206 246 184 246 152 C246 118 240 92 243 68 C246 40 266 24 288 26 C300 27 309 33 315 41 L362 22 C368 20 371 27 366 30 L326 55 L361 66 C367 69 364 77 357 75 L316 70 C302 72 290 76 286 88 C281 106 284 128 290 152 C298 184 312 206 308 244 C302 290 254 314 202 314 C146 314 92 294 62 262 C48 248 34 238 22 226 Z"/>
<path fill="none" stroke="${line}" stroke-width="5.5" stroke-linecap="round" d="M88 248 C124 226 172 224 212 238 C232 246 244 258 246 272 M112 268 C142 250 178 248 208 258 C222 263 230 272 232 282 M142 286 C164 274 184 272 202 278 C212 282 218 288 220 294"/>
<path fill="none" stroke="${line}" stroke-width="5.5" stroke-linecap="round" d="M252 96 C262 101 274 101 284 95"/>
<circle cx="287" cy="47" r="5.2" fill="${eye}"/>
<path fill="${ink}" d="M184 308 L194 308 L194 348 L222 364 L166 364 L184 350 Z M226 304 L236 301 L238 348 L266 364 L210 364 L228 350 Z"/></g>`;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
export async function shot(name, w, h, svg, bg) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(`<style>${css}${bg ? `body{background:${bg}}` : ''}svg{display:block}</style>${svg}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(80); await p.screenshot({ path: name, omitBackground: !bg }); await p.close(); }
if (process.argv[2] === 'test') { await shot('t.png', 900, 450, `<svg width="900" height="450" viewBox="0 0 800 400">${goose(INK, CREAM)}<g transform="translate(400 0)"><circle cx="200" cy="200" r="180" fill="${RED}"/>${goose(INK, CREAM)}</g></svg>`, CREAM); process.exit(0); }

const G = JSON.parse(readFileSync('glyphs.json', 'utf8')), k = (z) => z / G.u;
const wid = (t, z, ls) => [...t].reduce((a, c) => a + G.g[c][1] * z + ls, -ls);
/** a line of lettering as outlines; y is the baseline */
const line = (t, x, y, z, ls, col, anchor = 'm') => { let cx = anchor === 'm' ? x - wid(t, z, ls) / 2 : x; return `<g fill="${col}">` + [...t].map((c) => { const r = `<path transform="translate(${cx.toFixed(1)} ${y}) scale(${k(z).toFixed(5)} ${(-k(z)).toFixed(5)})" d="${G.g[c][0]}"/>`; cx += G.g[c][1] * z + ls; return c === ' ' ? '' : r; }).join('') + '</g>'; };
/** lettering round a circle, centred on angle a (0 = top), reading outward (or inward along the foot) */
const ring = (t, cx, cy, r, z, ls, col, a0, foot = false) => { const W = wid(t, z, ls), R = foot ? r + G.cap * z : r; let at = -W / 2; return `<g fill="${col}">` + [...t].map((c) => { const w = G.g[c][1] * z, mid = at + w / 2; at += w + ls; const th = (mid / r) * (foot ? -1 : 1) + a0; const deg = th * 180 / Math.PI; return c === ' ' ? '' : `<path transform="translate(${cx} ${cy}) rotate(${(foot ? deg + 180 : deg).toFixed(2)}) translate(${(-w / 2).toFixed(1)} ${foot ? R : -r}) scale(${k(z).toFixed(5)} ${(-k(z)).toFixed(5)})" d="${G.g[c][0]}"/>`; }).join('') + '</g>'; };
const at = (x, y, sc, g, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -sc : sc} ${sc})">${g}</g>`;
const V = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`;

// 1. Red moon: the goose crossing the disc, calling
const moon = (ink, ln, x, y, s) => at(x, y, s, `<circle cx="212" cy="196" r="172" fill="${RED}"/>${goose(ink, ln)}`);
// 2. Rooftop: a temple front, geese for the ornaments on its roof
const temple = (ink, ln, red) => `<path fill="${ink}" d="M400 262 L724 412 L724 438 L76 438 L76 412 Z"/><path fill="${red}" d="M400 306 L612 406 L188 406 Z"/><rect x="104" y="450" width="592" height="26" fill="${ink}"/>
${[0, 1, 2, 3, 4, 5].map((i) => { const x = 124 + i * 102.4; return `<path fill="${ink}" d="M${x} 488 h40 v12 h-5 l2 158 h7 v12 h-48 v-12 h7 l2 -158 h-5 z"/>`; }).join('')}
<rect x="92" y="680" width="616" height="18" fill="${ink}"/><rect x="64" y="704" width="672" height="20" fill="${ink}"/>
${at(400 - 82, 262 - 146 * 1 , 0.4, goose(ink, ln))}${at(752, 296, 0.29, goose(ink, ln), true)}${at(48, 296, 0.29, goose(ink, ln))}`;
// 3. Coin: the bird inside a beaded ring, the name round the edge
const coin = (ink, ln, face) => { const n = 72; return `<circle cx="400" cy="400" r="372" fill="${ink}"/><circle cx="400" cy="400" r="358" fill="${face}"/>${Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `<circle cx="${(400 + 338 * Math.cos(a)).toFixed(1)}" cy="${(400 + 338 * Math.sin(a)).toFixed(1)}" r="7.4" fill="${ink}"/>`; }).join('')}${ring('NIGHT', 400, 400, 262, 70, 11, ink, -1.32)}${ring('GEESE', 400, 400, 262, 70, 11, ink, 1.32)}${at(400 - 226, 400 - 208, 1.1, goose(ink, face))}<rect x="196" y="592" width="408" height="7" fill="${ink}"/><g fill="${RED}"><path d="M400 622 a27 27 0 1 0 20 45 a23 23 0 1 1 -20 -45z"/></g>`; };
// 4. Procession: three geese on a line above the name; the last one has heard something
const quiet = (ink, ln) => goose(ink, ln).replace(/d="M22 226[^"]*"/, 'd="M22 226 C48 234 74 228 102 218 C138 206 176 206 204 212 C232 206 246 184 246 152 C246 118 240 92 243 68 C246 40 266 24 288 26 C304 27 314 36 322 46 L366 56 C372 58 371 65 365 66 L318 72 C302 74 290 78 286 90 C281 108 284 128 290 152 C298 184 312 206 308 244 C302 290 254 314 202 314 C146 314 92 294 62 262 C48 248 34 238 22 226 Z"');
const march = (ink, ln, red) => `${at(100, 10, 0.62, quiet(ink, ln))}${at(330, 10, 0.62, quiet(ink, ln))}${at(560, 10, 0.62, goose(red, ln))}<rect x="60" y="236" width="780" height="7" fill="${ink}"/>`;
const wide = (mark, ink) => `${mark}${line('NIGHT GEESE', 900, 262, 176, 12, ink)}`;
export const L = {
  '1_red_moon': { sq: (i, l) => moon(i, l, 400 - 212 * 1.95 + 0, 400 - 196 * 1.95, 1.95), wd: (i, l) => moon(i, l, 20, 0, 1) + line('NIGHT GEESE', 452, 248, 134, 9, i, 's') },
  '2_rooftop': { sq: (i, l) => `<g transform="translate(0 -20)">${temple(i, l, RED)}</g>`, wd: (i, l) => `<g transform="translate(10 -28) scale(.55)">${temple(i, l, RED)}</g>` + line('NIGHT GEESE', 462, 248, 134, 9, i, 's') },
  '3_coin': { sq: (i, l, f) => coin(i, l, f), wd: (i, l, f) => `<g transform="translate(10 0) scale(.5)">${coin(i, l, f)}</g>` + line('NIGHT GEESE', 458, 248, 134, 9, i, 's') },
  '4_procession': { sq: (i, l) => `<g transform="translate(-18 238) scale(.93)">${march(i, l, RED)}</g>` + line('NIGHT GEESE', 400, 572, 103, 7, i), wd: (i, l) => `<g transform="translate(330 16) scale(.88)">${march(i, l, RED)}</g>` + line('NIGHT GEESE', 726, 370, 150, 14, i) },
};
if (process.argv[2] === 'all') {
  const { mkdirSync } = await import('node:fs'); mkdirSync('out', { recursive: true });
  const jobs = [];
  for (const [n, d] of Object.entries(L)) for (const [sh, w, h] of [['square', 800, 800], ['wide', 1460, 400]]) for (const [v, i, l, bg] of [['light', INK, CREAM, CREAM], ['dark', CREAM, INK, INK], ['transparent', INK, CREAM, null]]) {
    const svg = V(w, h, (sh === 'square' ? d.sq : d.wd)(i, l, l), bg); const f = `out/${n}_${sh}_${v}`; writeFileSync(f + '.svg', svg); jobs.push([f + '.png', w, h, svg, bg]);
  }
  for (const j of jobs) await shot(...j);
  const cell = (n, y) => { const d = L[n], [c, l] = [INK, CREAM]; return `<g transform="translate(40 ${y})"><g transform="scale(.45)">${V(800, 800, d.sq(c, l, l), CREAM)}</g><g transform="translate(400 0) scale(.45)">${V(800, 800, d.sq(CREAM, INK, INK), INK)}</g><g transform="translate(800 0) scale(.55)">${V(1460, 400, d.wd(c, l, l), CREAM)}</g><g transform="translate(800 240)"><g transform="scale(.12)">${V(800, 800, d.sq(c, l, l), CREAM)}</g><g transform="translate(120 0) scale(.08)">${V(800, 800, d.sq(CREAM, INK, INK), INK)}</g><g transform="translate(200 0) scale(.04)">${V(800, 800, d.sq(c, l, l), CREAM)}</g></g></g>`; };
  await shot('out/contact_sheet.png', 1680, 1680, V(1680, 1680, Object.keys(L).map((n, i) => cell(n, 40 + i * 410)).join(''), '#ffffff'), '#ffffff');
}
await b.close();
