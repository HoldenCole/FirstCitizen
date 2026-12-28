// The store pictures for Steam, made from the title picture of the game itself (src/ui/titleScene.ts) and its own lettering.
// node steam/make/art.mjs [name ...]   needs Playwright with a browser, and play/index.html (npm run release)
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
const root = resolve(import.meta.dirname, '../..'), { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const game = readFileSync(process.env.GAME ?? join(root, 'play/index.html'));
const srv = createServer((_, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(game); }); await new Promise((k) => srv.listen(0, '127.0.0.1', k));

// each picture: its size, the window on the scene [x, y, width], where the man stands [x and y of his feet in the scene, scale], and the lettering
// [left, top, size] in the picture's own pixels
const P = {
  'store/header_capsule_920x430.png': { w: 920, h: 430, win: [547, 96, 800], logo: [40, 66, 122] },
  'store/small_capsule_462x174.png': { w: 462, h: 174, win: [586, 141, 646], logo: [14, 17, 72] },
  'store/main_capsule_1232x706.png': { w: 1232, h: 706, win: [375, 66, 1150], man: [628, 908, 1.05], logo: [50, 40, 152] },
  'store/vertical_capsule_748x896.png': { w: 748, h: 896, win: [800, -128, 640], man: [960, 905, 1.15], logo: [0, 40, 140], centre: true },
  'store/page_background_1438x810.png': { w: 1438, h: 810, win: [0, 0, 1600], dim: 0.55 },
  'library/library_capsule_600x900.png': { w: 600, h: 900, win: [850, -150, 580], man: [975, 935, 1.15], logo: [0, 46, 124], centre: true },
  'library/library_header_920x430.png': { w: 920, h: 430, win: [547, 96, 800], logo: [40, 66, 122] },
  'library/library_hero_3840x1240.png': { w: 3840, h: 1240, win: [0, 130, 1600], man: [790, 780, 1.0] },
  'library/library_logo_1280x720.png': { w: 1280, h: 720, logo: [0, 48, 336], centre: true, clear: true },
  'event/event_cover_800x450.png': { w: 800, h: 450, win: [375, 66, 1150], man: [628, 908, 1.05], logo: [32, 26, 98] },
  'trailer/end_1920x1080.png': { w: 1920, h: 1080, win: [0, 0, 1600], man: [740, 908, 1.0], logo: [120, 130, 200] },
  'event/event_header_1920x622.png': { w: 1920, h: 622, win: [0, 130, 1600], man: [790, 780, 1.0], logo: [90, 110, 190] },
};
const want = process.argv.slice(2), b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const c = await b.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' }), p = await c.newPage();
await p.addInitScript(() => localStorage.setItem('first-citizen-prefs-v1', JSON.stringify({ sound: false, theme: 'light' })));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForSelector('.ts .ts-front'); await p.evaluate(() => document.fonts.ready);
await p.evaluate(() => {
  const g = (k) => document.querySelector(`.ts .${k}`), man = g('ts-man'), body = man.innerHTML; man.remove();
  window.L = { sky: g('ts-sky').innerHTML, clouds: g('ts-clouds').innerHTML, city: g('ts-city').innerHTML, life: g('ts-life').innerHTML, front: g('ts-front').innerHTML, man: body };
  document.head.insertAdjacentHTML('beforeend', '<style>.art,.art *{animation:none!important;transition:none!important}.art{position:fixed;inset:0;overflow:hidden}.art svg{position:absolute;inset:0;width:100%;height:100%}.art .ws{position:absolute;inset:0}.art b{position:absolute;font:400 1px/0.94 Marcellus;white-space:nowrap;letter-spacing:.01em}</style>');
});
for (const [name, o] of Object.entries(P)) {
  if (want.length && !want.some((x) => name.includes(x))) continue;
  await p.setViewportSize({ width: o.w, height: o.h });
  await p.evaluate((o) => {
    const ink = '#1b1815', bg = '#e9dcc4', s = (inner, vb) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
    let h = '';
    if (o.win) {
      const [x, y, w] = o.win, vb = `${x} ${y} ${w} ${(w * o.h) / o.w}`; h += s(L.sky, vb) + s(L.clouds, vb) + s(L.city, vb) + s(L.life, vb) + s(L.front, vb);
      if (o.man) h += s(`<g transform="translate(${o.man[0]} ${o.man[1]}) scale(${o.man[2]}) translate(-740 -908)">${L.man}</g>`, vb);
      if (o.dim) h += `<div class="ws" style="background:#15110d;opacity:${o.dim}"></div>`;
    }
    if (o.logo) h += (o.win ? '<style>.art .ts-birds{display:none}</style>' : '') + `<b style="left:${o.logo[0]}px;top:${o.logo[1]}px;${o.centre ? 'width:100%;text-align:center;' : ''}font-size:${o.logo[2]}px;color:${ink}">FIRST<br>CITIZEN</b>`;
    document.documentElement.style.cssText = document.body.style.cssText = o.clear ? 'background:transparent' : `background:${bg}`;
    document.body.innerHTML = `<div class="art">${h}</div>`;
  }, o);
  const out = join(root, 'steam', name); mkdirSync(dirname(out), { recursive: true });
  await p.screenshot({ path: out, omitBackground: !!o.clear }); console.log(name);
}
await b.close(); srv.close();
