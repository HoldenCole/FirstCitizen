const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs = require('fs');
exports.fs = fs; const D = __dirname; exports.D = D;
// a page opened as a file is now and then given an old copy of its storage by Chrome (4 loads in 10); at an address never
let srv; const at = async () => { if (!srv) { srv = require('http').createServer((q, r) => { try { const x = fs.readFileSync(D + '/../look3/' + decodeURIComponent(q.url.split('?')[0].slice(1))); r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(x); } catch { r.statusCode = 404; r.end(); } }); await new Promise((k) => srv.listen(0, '127.0.0.1', k)); srv.unref(); } return `http://127.0.0.1:${srv.address().port}/`; };
exports.launch = () => chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader'] });
exports.open = async (b, o = {}) => {
  const [w, h] = (o.vp || '1366x768').split('x').map(Number);
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700, acceptDownloads: true, deviceScaleFactor: 1 });
  const data = o.sav ? fs.readFileSync(o.sav, 'utf8') : null;
  await c.addInitScript(([d, pr, tut]) => { if (localStorage.getItem('zq')) return; localStorage.setItem('zq', '1'); if (d) localStorage.setItem('first-citizen-save-v2', d); localStorage.setItem('first-citizen-prefs-v1', JSON.stringify(pr)); if (!tut) localStorage.setItem('first-citizen-tutorial-done', '1'); }, [data, { sound: false, theme: o.theme || 'light', textSize: o.text || 100, portraits: o.art || 'cast', ...(o.prefs || {}) }, !!o.tour]);
  const p = await c.newPage(); p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => console.log('PAGEERR', e.message, (e.stack || '').slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
  await p.goto(await at() + (process.env.PG || 'coin.html')); await p.waitForSelector('.title-menu button', { timeout: 30000 }); await p.waitForTimeout(400);
  if (o.sav && !o.stay) { await p.locator('.title-menu button').first().click(); await p.waitForSelector('.app'); await p.waitForTimeout(500); }
  p.shot = (n, x = {}) => p.screenshot({ path: `${D}/shots/${n}.png`, ...x });
  p.tab = async (t) => { await p.locator(`[data-tab="${t}"]`).click(); await p.waitForTimeout(350); };
  return p;
};
// overflow, cut text, small targets inside a root
exports.audit = (p, sel = 'body') => p.evaluate((sel) => {
  const roots = [...document.querySelectorAll(sel)]; const root = roots.pop(); if (!root) return ['no root'];
  const W = innerWidth, out = [], phone = W < 700;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; };
  const nm = (e) => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).trim().split(/\s+/).join('.')} "${(e.innerText || e.getAttribute('aria-label') || '').slice(0, 45).replace(/\n/g, '|')}"`;
  if (document.documentElement.scrollWidth > W + 1) out.push('PAGE scrolls sideways ' + document.documentElement.scrollWidth);
  for (const e of root.querySelectorAll('*')) {
    if (e.closest("svg, .sr-only") || !vis(e)) continue; const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    let scx = false; for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(q).overflowX) && q !== document.body && q !== document.documentElement && !q.matches('.main,.modal,.app,.body')) { scx = true; break; }
    if (!scx && (r.right > W + 1 || r.left < -1) && e.innerText) out.push(`OFF ${nm(e)} ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (/hidden|clip/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2 && e.innerText && e.children.length < 3) out.push(`CUT ${nm(e)} ${e.clientWidth}<${e.scrollWidth}`);
    if (/hidden|clip/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 5 && e.innerText && !e.matches('.app,.body,body,html')) out.push(`CUTY ${nm(e)} ${e.clientHeight}<${e.scrollHeight}`);
    if (e.matches('.main,.modal') && e.scrollWidth > e.clientWidth + 1) out.push(`SIDESCROLL ${nm(e)} ${e.clientWidth}<${e.scrollWidth}`);
    if (e.matches('button,select,a,summary') && (r.height < (phone ? 30 : 20) || r.width < 20)) out.push(`SMALL ${nm(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return [...new Set(out)];
}, sel);
